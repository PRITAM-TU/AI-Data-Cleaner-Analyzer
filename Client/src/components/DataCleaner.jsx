import React, { useState, useCallback } from 'react'
import { toast } from 'react-hot-toast'
import axios from 'axios'
import FileUpload from './FileUpload'
import DataPreview from './DataPreview'
import AnalysisResults from './AnalysisResults'

const DataCleaner = () => {
  const [uploadedFile, setUploadedFile] = useState(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [results, setResults] = useState(null)
  const [activeTab, setActiveTab] = useState('upload')

  const handleFileUpload = useCallback((file) => {
    setUploadedFile(file)
    setResults(null)
    setActiveTab('preview')
  }, [])

  const handleCleanData = async () => {
    if (!uploadedFile) {
      toast.error('Please upload a file first')
      return
    }

    setIsProcessing(true)
    const formData = new FormData()
    formData.append('file', uploadedFile)

    try {
      const response = await axios.post('/api/clean', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          const progress = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          )
          // You can add a progress bar here
        },
      })

      setResults(response.data)
      setActiveTab('results')
      toast.success('Data cleaned successfully!')
    } catch (error) {
      console.error('Error cleaning data:', error)
      toast.error('Failed to clean data. Please try again.')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleReset = () => {
    setUploadedFile(null)
    setResults(null)
    setActiveTab('upload')
  }

  return (
    <div className="max-w-6xl mx-auto">
      {/* Navigation Tabs */}
      <div className="flex space-x-1 mb-8 bg-white rounded-xl p-1 shadow-sm">
        {[
          { id: 'upload', label: 'Upload', icon: '📁' },
          { id: 'preview', label: 'Preview', icon: '👀' },
          { id: 'results', label: 'Results', icon: '📊' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center space-x-2 px-4 py-3 rounded-lg font-medium transition-all duration-200 ${
              activeTab === tab.id
                ? 'bg-primary-600 text-white shadow-md'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="card">
        {activeTab === 'upload' && (
          <FileUpload onFileUpload={handleFileUpload} />
        )}

        {activeTab === 'preview' && uploadedFile && (
          <div className="animate-fade-in">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">
                Data Preview
              </h2>
              <div className="flex space-x-3">
                <button
                  onClick={handleReset}
                  className="btn-secondary"
                >
                  Upload New File
                </button>
                <button
                  onClick={handleCleanData}
                  disabled={isProcessing}
                  className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isProcessing ? (
                    <span className="flex items-center">
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Processing...
                    </span>
                  ) : (
                    'Clean & Analyze Data'
                  )}
                </button>
              </div>
            </div>
            <DataPreview file={uploadedFile} />
          </div>
        )}

        {activeTab === 'results' && results && (
          <AnalysisResults results={results} onReset={handleReset} />
        )}
      </div>
    </div>
  )
}

export default DataCleaner