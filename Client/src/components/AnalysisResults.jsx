import React, { useState } from 'react'

const AnalysisResults = ({ results, onReset }) => {
  const [activeSection, setActiveSection] = useState('summary')

  const downloadCleanedCSV = () => {
    const link = document.createElement('a')
    link.href = `data:text/csv;charset=utf-8,${encodeURIComponent(results.cleanedCsv)}`
    link.download = `cleaned_${results.originalFilename}`
    link.click()
  }

  const downloadReport = () => {
    const dataStr = JSON.stringify(results.summary, null, 2)
    const dataBlob = new Blob([dataStr], { type: 'application/json' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(dataBlob)
    link.download = `analysis_report_${results.originalFilename.replace('.csv', '.json')}`
    link.click()
  }

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex justify-between items-start mb-8">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Analysis Complete!
          </h2>
          <p className="text-gray-600">
            File: <span className="font-medium">{results.originalFilename}</span>
          </p>
        </div>
        <div className="flex space-x-3">
          <button onClick={downloadReport} className="btn-secondary">
            Download Report
          </button>
          <button onClick={downloadCleanedCSV} className="btn-primary">
            Download Cleaned CSV
          </button>
          <button onClick={onReset} className="btn-secondary">
            New Analysis
          </button>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex space-x-1 mb-6 border-b border-gray-200">
        {[
          { id: 'summary', label: 'Summary', icon: '📋' },
          { id: 'statistics', label: 'Statistics', icon: '📊' },
          { id: 'outliers', label: 'Outliers', icon: '🔍' },
          { id: 'cleaning', label: 'Cleaning Log', icon: '✨' },
        ].map((section) => (
          <button
            key={section.id}
            onClick={() => setActiveSection(section.id)}
            className={`flex items-center space-x-2 px-4 py-3 font-medium border-b-2 transition-colors ${
              activeSection === section.id
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <span>{section.icon}</span>
            <span>{section.label}</span>
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="space-y-6">
        {/* Summary Section */}
        {activeSection === 'summary' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="card text-center">
              <div className="text-3xl font-bold text-blue-600 mb-2">
                {results.summary.rows_processed}
              </div>
              <div className="text-gray-600">Rows Processed</div>
            </div>
            
            <div className="card text-center">
              <div className="text-3xl font-bold text-green-600 mb-2">
                {results.summary.missing_values_fixed}
              </div>
              <div className="text-gray-600">Missing Values Fixed</div>
            </div>
            
            <div className="card text-center">
              <div className="text-3xl font-bold text-orange-600 mb-2">
                {results.summary.outliers_detected}
              </div>
              <div className="text-gray-600">Outliers Detected</div>
            </div>

            <div className="md:col-span-3 card">
              <h4 className="font-semibold text-gray-900 mb-4">Cleaning Strategies Applied</h4>
              <div className="space-y-2">
                {Object.entries(results.summary.cleaning_strategies).map(([column, strategy]) => (
                  <div key={column} className="flex justify-between items-center py-2 border-b border-gray-100">
                    <span className="font-medium text-gray-700">{column}</span>
                    <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm">
                      {strategy}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Statistics Section */}
        {activeSection === 'statistics' && (
          <div className="space-y-6">
            {Object.entries(results.summary.statistics).map(([column, stats]) => (
              <div key={column} className="card">
                <h4 className="font-semibold text-gray-900 mb-4">{column}</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <label className="text-sm text-gray-500">Mean</label>
                    <div className="font-medium">{stats.mean?.toFixed(2) || 'N/A'}</div>
                  </div>
                  <div>
                    <label className="text-sm text-gray-500">Std Dev</label>
                    <div className="font-medium">{stats.std?.toFixed(2) || 'N/A'}</div>
                  </div>
                  <div>
                    <label className="text-sm text-gray-500">Min</label>
                    <div className="font-medium">{stats.min?.toFixed(2) || 'N/A'}</div>
                  </div>
                  <div>
                    <label className="text-sm text-gray-500">Max</label>
                    <div className="font-medium">{stats.max?.toFixed(2) || 'N/A'}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Outliers Section */}
        {activeSection === 'outliers' && (
          <div className="card">
            <h4 className="font-semibold text-gray-900 mb-4">Detected Outliers</h4>
            {results.summary.outliers_details && Object.keys(results.summary.outliers_details).length > 0 ? (
              <div className="space-y-4">
                {Object.entries(results.summary.outliers_details).map(([column, outliers]) => (
                  <div key={column}>
                    <h5 className="font-medium text-gray-700 mb-2">{column}</h5>
                    <div className="bg-gray-50 rounded-lg p-3">
                      <span className="text-sm text-gray-600">
                        {outliers.length} outliers detected at rows: {outliers.join(', ')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                No outliers detected in your data! 🎉
              </div>
            )}
          </div>
        )}

        {/* Cleaning Log Section */}
        {activeSection === 'cleaning' && (
          <div className="card">
            <h4 className="font-semibold text-gray-900 mb-4">Cleaning Process Log</h4>
            <div className="space-y-3">
              {results.summary.cleaning_log?.map((log, index) => (
                <div key={index} className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
                  <span className="text-blue-500 mt-1">•</span>
                  <div>
                    <div className="font-medium text-gray-900">{log.action}</div>
                    <div className="text-sm text-gray-600">{log.details}</div>
                    <div className="text-xs text-gray-500 mt-1">{log.timestamp}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default AnalysisResults