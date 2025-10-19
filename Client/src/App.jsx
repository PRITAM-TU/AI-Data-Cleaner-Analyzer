import React from 'react'
import DataCleaner from './components/DataCleaner'
import { Toaster } from 'react-hot-toast'

function App() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        <header className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            AI Data Cleaner & Analyzer
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Upload your CSV files and let AI automatically clean missing values, 
            detect outliers, and provide detailed analysis.
          </p>
        </header>
        <DataCleaner />
      </div>
      <Toaster position="top-right" />
    </div>
  )
}

export default App