import React, { useState, useEffect } from 'react'
import Papa from 'papaparse'

const DataPreview = ({ file }) => {
  const [data, setData] = useState([])
  const [headers, setHeaders] = useState([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const readFile = () => {
      Papa.parse(file, {
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true,
        complete: (results) => {
          setHeaders(results.meta.fields || [])
          setData(results.data.slice(0, 10)) // Show first 10 rows
          setIsLoading(false)
        },
        error: (error) => {
          console.error('Error parsing CSV:', error)
          setIsLoading(false)
        }
      })
    }

    readFile()
  }, [file])

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="animate-slide-up">
      <div className="mb-4 flex justify-between items-center">
        <h3 className="text-lg font-semibold text-gray-900">
          Preview: {file.name}
        </h3>
        <span className="text-sm text-gray-500">
          Showing first 10 rows • {data.length} total rows preview
        </span>
      </div>
      
      <div className="overflow-x-auto border border-gray-200 rounded-lg">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              {headers.map((header, index) => (
                <th
                  key={index}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {data.map((row, rowIndex) => (
              <tr key={rowIndex} className="hover:bg-gray-50">
                {headers.map((header, colIndex) => (
                  <td
                    key={colIndex}
                    className="px-6 py-4 whitespace-nowrap text-sm text-gray-900"
                  >
                    {row[header] === null || row[header] === undefined 
                      ? <span className="text-red-500 font-medium">NULL</span>
                      : String(row[header])
                    }
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      {data.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          No data found in the CSV file
        </div>
      )}
    </div>
  )
}

export default DataPreview