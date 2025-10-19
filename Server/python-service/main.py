from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import pandas as pd
import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.impute import SimpleImputer
from scipy import stats
import io
import json
from datetime import datetime
import logging
from typing import Dict, Any, List
import aiofiles
import os

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="AI Data Cleaning Service")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class DataCleaner:
    def __init__(self):
        self.cleaning_log = []
    
    def log_action(self, action: str, details: str):
        """Log cleaning actions with timestamp"""
        log_entry = {
            "timestamp": datetime.now().isoformat(),
            "action": action,
            "details": details
        }
        self.cleaning_log.append(log_entry)
        logger.info(f"{action}: {details}")
    
    def detect_column_types(self, df: pd.DataFrame) -> Dict[str, str]:
        """Detect column data types"""
        column_types = {}
        for col in df.columns:
            if pd.api.types.is_numeric_dtype(df[col]):
                # Check if it's actually categorical with numeric codes
                unique_ratio = df[col].nunique() / len(df)
                if unique_ratio < 0.05 and df[col].nunique() < 20:
                    column_types[col] = 'categorical'
                else:
                    column_types[col] = 'numerical'
            else:
                column_types[col] = 'categorical'
        return column_types
    
    def handle_missing_values(self, df: pd.DataFrame, column_types: Dict[str, str]) -> pd.DataFrame:
        """Handle missing values with appropriate strategies"""
        df_clean = df.copy()
        strategies_applied = {}
        
        for col in df.columns:
            missing_count = df[col].isnull().sum()
            if missing_count > 0:
                col_type = column_types.get(col, 'categorical')
                
                if col_type == 'numerical':
                    # For numerical columns, use mean imputation
                    imputer = SimpleImputer(strategy='mean')
                    df_clean[col] = imputer.fit_transform(df[[col]]).ravel()
                    strategy = 'mean_imputation'
                    self.log_action(
                        "Missing values imputed", 
                        f"Column '{col}': {missing_count} missing values filled with mean"
                    )
                else:
                    # For categorical columns, use mode imputation
                    imputer = SimpleImputer(strategy='most_frequent')
                    df_clean[col] = imputer.fit_transform(df[[col]]).ravel()
                    strategy = 'mode_imputation'
                    self.log_action(
                        "Missing values imputed", 
                        f"Column '{col}': {missing_count} missing values filled with mode"
                    )
                
                strategies_applied[col] = strategy
        
        return df_clean, strategies_applied
    
    def detect_outliers_isolation_forest(self, df: pd.DataFrame, numerical_columns: List[str]) -> Dict[str, List[int]]:
        """Detect outliers using Isolation Forest"""
        outliers = {}
        
        if not numerical_columns:
            return outliers
            
        # Use only numerical columns for outlier detection
        numerical_data = df[numerical_columns].select_dtypes(include=[np.number])
        
        if len(numerical_columns) == 0:
            return outliers
            
        # Handle any remaining NaN values
        numerical_data = numerical_data.fillna(numerical_data.mean())
        
        iso_forest = IsolationForest(contamination=0.1, random_state=42)
        outlier_preds = iso_forest.fit_predict(numerical_data)
        
        outlier_indices = np.where(outlier_preds == -1)[0]
        
        if len(outlier_indices) > 0:
            self.log_action(
                "Outliers detected", 
                f"Isolation Forest: Found {len(outlier_indices)} outliers"
            )
            outliers['isolation_forest'] = outlier_indices.tolist()
        
        return outliers
    
    def detect_outliers_zscore(self, df: pd.DataFrame, numerical_columns: List[str]) -> Dict[str, List[int]]:
        """Detect outliers using Z-score method"""
        outliers = {}
        
        for col in numerical_columns:
            if pd.api.types.is_numeric_dtype(df[col]):
                # Remove NaN values for z-score calculation
                clean_data = df[col].dropna()
                if len(clean_data) == 0:
                    continue
                    
                z_scores = np.abs(stats.zscore(clean_data))
                outlier_indices = np.where(z_scores > 3)[0]
                
                # Map back to original DataFrame indices
                original_indices = clean_data.index[outlier_indices].tolist()
                
                if original_indices:
                    outliers[col] = original_indices
                    self.log_action(
                        "Outliers detected", 
                        f"Z-score: Column '{col}' has {len(original_indices)} outliers"
                    )
        
        return outliers
    
    def calculate_statistics(self, df: pd.DataFrame) -> Dict[str, Dict[str, float]]:
        """Calculate comprehensive statistics for numerical columns"""
        statistics = {}
        
        for col in df.columns:
            if pd.api.types.is_numeric_dtype(df[col]):
                col_data = df[col].dropna()
                if len(col_data) > 0:
                    statistics[col] = {
                        'mean': float(col_data.mean()),
                        'median': float(col_data.median()),
                        'std': float(col_data.std()),
                        'min': float(col_data.min()),
                        'max': float(col_data.max()),
                        'q25': float(col_data.quantile(0.25)),
                        'q75': float(col_data.quantile(0.75)),
                        'missing_values': int(df[col].isnull().sum()),
                        'total_values': len(df[col])
                    }
        
        return statistics
    
    def clean_data(self, df: pd.DataFrame) -> Dict[str, Any]:
        """Main data cleaning pipeline"""
        self.cleaning_log = []  # Reset log
        original_shape = df.shape
        
        self.log_action("Data loading", f"Loaded dataset with {original_shape[0]} rows and {original_shape[1]} columns")
        
        # Step 1: Detect column types
        column_types = self.detect_column_types(df)
        self.log_action("Column analysis", f"Detected {sum(1 for t in column_types.values() if t == 'numerical')} numerical and {sum(1 for t in column_types.values() if t == 'categorical')} categorical columns")
        
        # Step 2: Handle missing values
        df_clean, strategies_applied = self.handle_missing_values(df, column_types)
        missing_values_fixed = df.isnull().sum().sum() - df_clean.isnull().sum().sum()
        
        # Step 3: Detect outliers
        numerical_columns = [col for col, col_type in column_types.items() if col_type == 'numerical']
        
        outliers_if = self.detect_outliers_isolation_forest(df_clean, numerical_columns)
        outliers_zscore = self.detect_outliers_zscore(df_clean, numerical_columns)
        
        # Combine outliers
        all_outlier_indices = set()
        if 'isolation_forest' in outliers_if:
            all_outlier_indices.update(outliers_if['isolation_forest'])
        
        for col_outliers in outliers_zscore.values():
            all_outlier_indices.update(col_outliers)
        
        # Step 4: Calculate statistics
        statistics = self.calculate_statistics(df_clean)
        
        # Prepare summary
        summary = {
            'rows_processed': original_shape[0],
            'columns_processed': original_shape[1],
            'missing_values_fixed': int(missing_values_fixed),
            'outliers_detected': len(all_outlier_indices),
            'cleaning_strategies': strategies_applied,
            'column_types': column_types,
            'statistics': statistics,
            'outliers_details': {
                'isolation_forest': outliers_if.get('isolation_forest', []),
                'z_score': outliers_zscore
            },
            'cleaning_log': self.cleaning_log
        }
        
        return df_clean, summary

@app.post("/clean")
async def clean_data(file: UploadFile = File(...)):
    """Endpoint to clean uploaded CSV data"""
    try:
        # Validate file type
        if not file.filename.endswith('.csv'):
            raise HTTPException(status_code=400, detail="Only CSV files are supported")
        
        # Read the uploaded file
        contents = await file.read()
        
        try:
            # Try different encodings
            try:
                df = pd.read_csv(io.StringIO(contents.decode('utf-8')))
            except UnicodeDecodeError:
                df = pd.read_csv(io.StringIO(contents.decode('latin-1')))
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Error reading CSV file: {str(e)}")
        
        # Initialize cleaner and process data
        cleaner = DataCleaner()
        df_clean, summary = cleaner.clean_data(df)
        
        # Convert cleaned DataFrame back to CSV
        cleaned_csv = df_clean.to_csv(index=False)
        
        # Prepare response
        response = {
            "original_filename": file.filename,
            "summary": summary,
            "cleaned_csv": cleaned_csv
        }
        
        return response
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error processing file: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "service": "Python Data Cleaning Service"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=5001)