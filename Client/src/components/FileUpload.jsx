import React, { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { toast } from 'react-hot-toast'

const FileUpload = ({ onFileUpload }) => {
  const [isDragging, setIsDragging] = useState(false)

  const onDrop = useCallback((acceptedFiles) => {
    const file = acceptedFiles[0]
    if (file) {
      if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
        toast.error('Please upload a CSV file')
        return
      }
      onFileUpload(file)
      toast.success('File uploaded successfully!')
    }
  }, [onFileUpload])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/csv': ['.csv']
    },
    multiple: false,
    onDragEnter: () => setIsDragging(true),
    onDragLeave: () => setIsDragging(false),
    onDropAccepted: () => setIsDragging(false),
    onDropRejected: () => {
      setIsDragging(false)
      toast.error('Please upload a valid CSV file')
    }
  })

  return (
    <div className="text-center p-8">
      <div
        {...getRootProps()}
        className={`
          border-2 border-dashed rounded-2xl p-12 transition-all duration-300 cursor-pointer
          ${
            isDragActive || isDragging
              ? 'border-primary-500 bg-primary-50 scale-105'
              : 'border-gray-300 hover:border-primary-400 hover:bg-gray-50'
          }
        `}
      >
        <input {...getInputProps()} />
        <div className="space-y-4">
          <div className="text-6xl">📊</div>
          <h3 className="text-2xl font-bold text-gray-900">
            {isDragActive ? 'Drop your CSV file here' : 'Upload your CSV file'}
          </h3>
          <p className="text-gray-600 max-w-md mx-auto">
            Drag & drop your CSV file here, or click to browse. Our AI will clean missing values, 
            detect outliers, and provide detailed analysis.
          </p>
          <button className="btn-primary mt-4">
            Choose File
          </button>
        </div>
      </div>
      
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
        <div className="text-center">
          <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <span className="text-2xl">🔍</span>
          </div>
          <h4 className="font-semibold text-gray-900">Missing Value Detection</h4>
          <p className="text-sm text-gray-600 mt-1">Automatically identify and impute missing values</p>
        </div>
        
        <div className="text-center">
          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <span className="text-2xl">📈</span>
          </div>
          <h4 className="font-semibold text-gray-900">Outlier Detection</h4>
          <p className="text-sm text-gray-600 mt-1">Find anomalies using Isolation Forest and Z-score</p>
        </div>
        
        <div className="text-center">
          <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <span className="text-2xl">📋</span>
          </div>
          <h4 className="font-semibold text-gray-900">Detailed Analysis</h4>
          <p className="text-sm text-gray-600 mt-1">Get comprehensive statistics and cleaning report</p>
        </div>
      </div>
    </div>
  )
}

export default FileUpload