import React, { useState } from 'react';
import { PortfolioData } from './types';
import FileUpload from './components/FileUpload';
import Dashboard from './components/Dashboard';
import { LogoIcon, DownloadIcon } from './components/icons';
import { generatePdfReport } from './services/reportGenerator';

const App: React.FC = () => {
  const [portfolioData, setPortfolioData] = useState<PortfolioData | null>(null);
  // State for AI insights is lifted up to be available for PDF generation
  const [commentary, setCommentary] = useState<string>('');
  const [underperformance, setUnderperformance] = useState<string>('');
  const [actionables, setActionables] = useState<string>('');
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDataLoaded = (data: PortfolioData) => {
    setPortfolioData(data);
    // Reset AI content when new data is loaded
    setCommentary('');
    setUnderperformance('');
    setActionables('');
  };
  
  const handleReset = () => {
    setPortfolioData(null);
  };

  const handleDownload = async () => {
    if (!portfolioData) return;
    setIsDownloading(true);
    try {
      await generatePdfReport(portfolioData, commentary, underperformance, actionables);
    } catch (error) {
      console.error("Failed to generate PDF report:", error);
      alert("An error occurred while generating the PDF. Please try again.");
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800 font-sans">
      <header className="bg-white shadow-md">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <LogoIcon />
              <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
                LIGHTPILLAR RM Portfolio AI Analyser
              </h1>
            </div>
            {portfolioData && (
              <div className="flex items-center space-x-4">
                <button
                  onClick={handleDownload}
                  disabled={isDownloading}
                  className="p-2 bg-gray-200 text-gray-700 font-semibold rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors duration-200 disabled:opacity-50 disabled:cursor-wait"
                  aria-label="Download Report"
                >
                  {isDownloading ? (
                     <svg className="animate-spin h-5 w-5 text-indigo-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  ) : (
                    <DownloadIcon />
                  )}
                </button>
                <button 
                  onClick={handleReset}
                  className="px-4 py-2 bg-indigo-600 text-white font-semibold rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors duration-200"
                >
                  Analyze New Portfolio
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
      
      <main className="container mx-auto p-4 sm:p-6 lg:p-8">
        {!portfolioData ? (
          <FileUpload onDataLoaded={handleDataLoaded} />
        ) : (
          <Dashboard
            portfolioData={portfolioData}
            commentary={commentary}
            setCommentary={setCommentary}
            underperformance={underperformance}
            setUnderperformance={setUnderperformance}
            actionables={actionables}
            setActionables={setActionables}
          />
        )}
      </main>
    </div>
  );
};

export default App;