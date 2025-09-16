import React, { useState, useCallback } from 'react';
import { PortfolioData, Scheme, SchemeInput } from '../types';
import { enrichSchemeData } from '../services/geminiService';
import { UploadIcon } from './icons';

interface FileUploadProps {
  onDataLoaded: (data: PortfolioData) => void;
}

const EXPECTED_HEADERS = [
    'SchemeName', 'FolioNumber', 'InvestmentDate', 'DaysInvested', 
    'BalanceUnits', 'AverageCost', 'InvestedValue', 'NAV', 
    'CurrentValue', 'AbsoluteReturn%', 'XIRR%', 
    'PortfolioAbsoluteGrowth%', 'PortfolioXIRR'
];

const FileUpload: React.FC<FileUploadProps> = ({ onDataLoaded }) => {
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const processAndEnrichData = useCallback(async (csvData: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const rows = csvData.trim().split('\n');

      if (rows.length < 2) {
        throw new Error("CSV file is invalid. It must contain a header row and at least one data row.");
      }
      
      const headerRow = rows.shift()!.trim().split(',');
      const actualHeaders = headerRow.map(h => h.trim().toLowerCase());
      const expectedHeadersLower = EXPECTED_HEADERS.map(h => h.toLowerCase());


      if (actualHeaders.length !== expectedHeadersLower.length || 
          !actualHeaders.every((header, index) => header === expectedHeadersLower[index])) {
        throw new Error(`Invalid CSV headers. The first row must contain the following headers in order (case-insensitive, no spaces): ${EXPECTED_HEADERS.join(', ')}`);
      }

      if (rows.length === 0 || (rows.length === 1 && rows[0].trim() === '')) {
        throw new Error("CSV file contains headers but no data rows.");
      }

      const initialSchemes: SchemeInput[] = rows.map((row, index) => {
        const values = row.trim().split(',');
        if (values.length !== 13) {
            throw new Error(`Invalid data in row ${index + 2} (data row ${index + 1}). Expected 13 columns, but found ${values.length}.`);
        }
        
        const [
            schemeName,
            folioNumber,
            investmentDate,
            daysInvestedStr,
            balanceUnitsStr,
            averageCostStr,
            investedValueStr,
            navStr,
            currentValueStr,
            absoluteReturnPercentStr,
            xirrStr,
            portfolioAbsoluteGrowthPercentStr,
            portfolioXIRRStr
        ] = values;

        const daysInvested = parseFloat(daysInvestedStr);
        const balanceUnits = parseFloat(balanceUnitsStr);
        const averageCost = parseFloat(averageCostStr);
        const investedValue = parseFloat(investedValueStr);
        const nav = parseFloat(navStr);
        const currentValue = parseFloat(currentValueStr);
        const absoluteReturnPercent = parseFloat(absoluteReturnPercentStr);
        const xirr = parseFloat(xirrStr);
        const portfolioAbsoluteGrowthPercent = parseFloat(portfolioAbsoluteGrowthPercentStr);
        const portfolioXIRR = parseFloat(portfolioXIRRStr);

        if ([daysInvested, balanceUnits, averageCost, investedValue, nav, currentValue, absoluteReturnPercent, xirr, portfolioAbsoluteGrowthPercent, portfolioXIRR].some(isNaN)) {
            throw new Error(`Invalid numeric data found on data row ${index + 1}. Please check the file's numeric columns.`);
        }

        return {
            schemeName,
            folioNumber,
            investmentDate,
            daysInvested,
            balanceUnits,
            averageCost,
            investedValue,
            nav,
            currentValue,
            absoluteReturnPercent,
            xirr,
            portfolioAbsoluteGrowthPercent,
            portfolioXIRR
        };
      });
      
      const schemes: Scheme[] = await enrichSchemeData(initialSchemes);
      
      if(schemes.some(s => s.benchmarkName === 'Error fetching')) {
           setError("Could not fetch category or benchmark data for some schemes. The displayed data might be incomplete.");
      }

      // Portfolio-level percentage data is sourced directly from the CSV
      const absoluteGrowthPercentage = initialSchemes[0].portfolioAbsoluteGrowthPercent;
      const overallXIRR = initialSchemes[0].portfolioXIRR;

      // Other metrics are calculated from scheme data
      const totalInvested = schemes.reduce((sum, s) => sum + s.investedValue, 0);
      const totalCurrentValue = schemes.reduce((sum, s) => sum + s.currentValue, 0);
      // Absolute growth in currency is calculated, not sourced from CSV.
      const absoluteGrowth = totalCurrentValue - totalInvested;
      
      const portfolioData: PortfolioData = {
        schemes,
        totalInvested,
        totalCurrentValue,
        absoluteGrowth,
        absoluteGrowthPercentage,
        overallXIRR,
      };

      onDataLoaded(portfolioData);

    } catch (e: any) {
      console.error("Data Processing Error:", e);
      setError(e.message || "An unexpected error occurred while processing the file.");
    } finally {
        setIsLoading(false);
    }
  }, [onDataLoaded]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        processAndEnrichData(content);
      };
      reader.readAsText(file);
    }
  };

  const handleDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isLoading) setIsDragging(true);
  }, [isLoading]);

  const handleDragLeave = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    if (isLoading) return;
    
    const file = event.dataTransfer.files?.[0];
    if (file && file.type === 'text/csv') {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        processAndEnrichData(content);
      };
      reader.readAsText(file);
    } else {
        setError("Invalid file type. Please upload a .csv file.");
    }
  }, [processAndEnrichData, isLoading]);
  
  if (isLoading) {
    return (
        <div className="max-w-4xl mx-auto bg-white p-8 rounded-lg shadow-lg text-center">
             <h2 className="text-2xl font-bold text-gray-800 mb-4">Processing Portfolio...</h2>
             <div className="flex justify-center items-center my-6">
                <svg className="animate-spin h-10 w-10 text-indigo-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
             </div>
             <p className="text-gray-600">Identifying fund categories and fetching the latest benchmark returns.</p>
             <p className="text-sm text-gray-500">This may take a moment...</p>
        </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto bg-white p-8 rounded-lg shadow-lg text-center">
      <h2 className="text-2xl font-bold text-gray-800 mb-4">Upload Portfolio Report</h2>
      <p className="text-gray-600 mb-6">
        Upload the client's portfolio data as a CSV file to begin the analysis.
      </p>

      <div 
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-lg p-10 transition-colors duration-200 ${isDragging ? 'border-indigo-500 bg-indigo-50' : 'border-gray-300 bg-gray-50'}`}
      >
        <div className="flex flex-col items-center">
          <UploadIcon />
          <p className="mt-4 text-lg text-gray-600">
            <label htmlFor="file-upload" className="font-semibold text-indigo-600 hover:text-indigo-500 cursor-pointer">
              Click to upload
            </label>
             {' '}or drag and drop
          </p>
          <p className="text-sm text-gray-500">CSV file only</p>
          <input id="file-upload" name="file-upload" type="file" className="sr-only" accept=".csv" onChange={handleFileChange} />
        </div>
      </div>
      
      {error && (
        <div className="mt-4 text-red-600 bg-red-100 p-3 rounded-md">
          <strong>Error:</strong> {error}
        </div>
      )}

      <div className="mt-8 text-left bg-gray-100 p-6 rounded-lg">
        <h3 className="text-lg font-semibold text-gray-700 mb-3">CSV Format Instructions</h3>
        <p className="text-sm text-gray-600 mb-2">
            The CSV file <strong>must</strong> contain a header row with the following 13 column names, in this exact order. Headers are case-insensitive and should not contain spaces.
        </p>
        <ol className="list-decimal list-inside text-sm text-gray-600 space-y-1 mt-3 pl-2 font-mono" style={{ columns: 2 }}>
          {EXPECTED_HEADERS.map(header => <li key={header}>{header}</li>)}
        </ol>
        <p className="text-sm text-gray-600 mt-3">
          - The values for `PortfolioAbsoluteGrowth%` and `PortfolioXIRR` should be the same for every row.<br/>
          - Do not include currency symbols or commas in numeric fields.<br/>
          - Fund category and benchmark data will be fetched automatically based on the 'SchemeName' column.
        </p>
      </div>
    </div>
  );
};

export default FileUpload;