const express = require('express')
const multer = require('multer')
const mongoose = require('mongoose')
const cors = require('cors')
const axios = require('axios')
const path = require('path')
const fs = require('fs').promises
require('dotenv').config()

const app = express()

// Middleware
app.use(cors())
app.use(express.json())

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb+srv://pritamtung03_db_user:S6mSSwru1B3Sg9JX@cluster0.8a0xcwx.mongodb.net/datacleaner')
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err))

// MongoDB Schemas
const cleaningLogSchema = new mongoose.Schema({
  originalFilename: String,
  uploadTime: { type: Date, default: Date.now },
  fileSize: Number,
  rowsProcessed: Number,
  missingValuesFixed: Number,
  outliersDetected: Number,
  cleaningStrategies: Object,
  statistics: Object,
  cleaningLog: Array,
  pythonServiceResponse: Object
})

const CleaningLog = mongoose.model('CleaningLog', cleaningLogSchema)

// Multer configuration for file upload
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(__dirname, 'uploads')
    try {
      await fs.access(uploadDir)
    } catch {
      await fs.mkdir(uploadDir, { recursive: true })
    }
    cb(null, uploadDir)
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, file.fieldname + '-' + uniqueSuffix + '.csv')
  }
})

const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true)
    } else {
      cb(new Error('Only CSV files are allowed'), false)
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
})

// Routes
app.post('/api/clean', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' })
    }

    console.log('Processing file:', req.file.originalname)

    // Read the uploaded file
    const fileBuffer = await fs.readFile(req.file.path)
    
    // Send to Python service for cleaning
    const formData = new FormData()
    const blob = new Blob([fileBuffer], { type: 'text/csv' })
    formData.append('file', blob, req.file.originalname)

    const pythonResponse = await axios.post(
      `${process.env.PYTHON_SERVICE_URL}/clean`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 300000 // 5 minutes timeout
      }
    )

    // Save to MongoDB
    const cleaningLog = new CleaningLog({
      originalFilename: req.file.originalname,
      fileSize: req.file.size,
      rowsProcessed: pythonResponse.data.summary.rows_processed,
      missingValuesFixed: pythonResponse.data.summary.missing_values_fixed,
      outliersDetected: pythonResponse.data.summary.outliers_detected,
      cleaningStrategies: pythonResponse.data.summary.cleaning_strategies,
      statistics: pythonResponse.data.summary.statistics,
      cleaningLog: pythonResponse.data.summary.cleaning_log,
      pythonServiceResponse: pythonResponse.data
    })

    await cleaningLog.save()

    // Clean up uploaded file
    await fs.unlink(req.file.path)

    // Send response to client
    res.json({
      originalFilename: req.file.originalname,
      summary: pythonResponse.data.summary,
      cleanedCsv: pythonResponse.data.cleaned_csv
    })

  } catch (error) {
    console.error('Error processing file:', error)
    
    // Clean up uploaded file in case of error
    if (req.file) {
      try {
        await fs.unlink(req.file.path)
      } catch (unlinkError) {
        console.error('Error deleting uploaded file:', unlinkError)
      }
    }

    if (error.code === 'ECONNREFUSED') {
      return res.status(503).json({ 
        error: 'Data cleaning service is unavailable. Please try again later.' 
      })
    }

    res.status(500).json({ 
      error: 'Failed to process file',
      details: error.message 
    })
  }
})

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    service: 'Node.js Backend'
  })
})

// Get cleaning history
app.get('/api/history', async (req, res) => {
  try {
    const history = await CleaningLog.find()
      .sort({ uploadTime: -1 })
      .limit(50)
      .select('originalFilename uploadTime rowsProcessed missingValuesFixed outliersDetected')
    
    res.json(history)
  } catch (error) {
    console.error('Error fetching history:', error)
    res.status(500).json({ error: 'Failed to fetch history' })
  }
})

const PORT = process.env.PORT || 5000
app.listen(PORT, () => {
  console.log(`Node.js server running on port ${PORT}`)
})