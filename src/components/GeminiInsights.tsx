import React, { useState } from 'react';
import { PortfolioData } from '../types';
import { generateMarketCommentary, generateUnderperformanceAnalysis, generateActionables } from '../services/geminiService';

interface GeminiInsightsProps {
  portfolioData: PortfolioData;
  commentary: string;
  setCommentary: (value: string) => void;
  underperformance: string;
  setUnderperformance: (value: string) => void;
  actionables: string;
  setActionables: (value: string) => void;
}

enum InsightType {
  Commentary = 'COMMENTARY',
  Underperformance = 'UNDERPERFORMANCE',
  Actionables = 'ACTIONABLES',
}

const GeminiInsights: React.FC<GeminiInsightsProps> = ({ 
    portfolioData,
    commentary,
    setCommentary,
    underperformance,
    setUnderperformance,
    actionables,
    setActionables
}) => {
  const [loading, setLoading] = useState<InsightType | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async (type: InsightType) => {
    setLoading(type);
    setError(null);
    try {
      let result = '';
      if (type === InsightType.Commentary) {
        result = await generateMarketCommentary(portfolioData);
        setCommentary(result);
      } else if (type === InsightType.Underperformance) {
        result = await generateUnderperformanceAnalysis(portfolioData);
        setUnderperformance(result);
      } else if (type === InsightType.Actionables) {
        result = await generateActionables(portfolioData);
        setActionables(result);
      }
    } catch (e: any) {
      setError(`Failed to generate ${type.toLowerCase()}. Please try again.`);
      console.error(e);
    } finally {
      setLoading(null);
    }
  };

  const renderContent = (content: string) => {
    // This regex splits by newline but keeps list items (like "- item") together with their heading.
    const sections = content.split(/\n(?!\s*[-*•])/); 
    
    return sections.map((section, index) => {
        // Further split each section into lines for paragraph/list rendering
        const lines = section.trim().split('\n');
        return (
            <div key={index} className="mb-4">
                {lines.map((line, lineIndex) => {
                    const isListItem = /^\s*[-*•]/.test(line);
                    if (isListItem) {
                        return <p key={lineIndex} className="ml-4">{line}</p>;
                    }
                    // Treat lines that are short and end without a period as potential headings
                    const isHeading = line.length < 80 && !line.endsWith('.') && line.trim() !== '';
                     if(isHeading && lineIndex === 0 && sections.length > 1) {
                         return <h5 key={lineIndex} className="font-semibold text-gray-700 mt-2 mb-1">{line}</h5>
                     }
                    return <p key={lineIndex} className="mb-2">{line}</p>;
                })}
            </div>
        );
    });
  };
  
  const InsightCard: React.FC<{
    title: string;
    type: InsightType;
    content: string;
    onGenerate: () => void;
  }> = ({ title, type, content, onGenerate }) => (
    <div className="border border-gray-200 rounded-lg p-4 flex flex-col">
        <div className="flex justify-between items-center mb-4">
            <h4 className="text-lg font-semibold text-gray-700">{title}</h4>
            <button
                onClick={onGenerate}
                disabled={!!loading}
                className="px-4 py-2 bg-indigo-600 text-white font-semibold rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors duration-200 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center"
            >
                {loading === type ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Generating...</span>
                  </>
                ) : 'Generate'}
            </button>
        </div>
        <div className="flex-grow">
            {loading === type ? (
                <div className="text-center p-4 text-gray-500 flex items-center justify-center h-full">Generating...</div>
            ) : content ? (
                <div className="prose prose-sm max-w-none text-gray-600 bg-gray-50 p-4 rounded-md h-full">
                    {renderContent(content)}
                </div>
            ) : (
                 <div className="text-center p-4 text-gray-400 italic flex items-center justify-center h-full">Click "Generate" to see AI insights.</div>
            )}
        </div>
    </div>
  );

  return (
    <div className="space-y-6">
       {error && <div className="p-4 bg-red-100 text-red-700 rounded-md">{error}</div>}
       <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <InsightCard 
                title="Market Commentary"
                type={InsightType.Commentary}
                content={commentary}
                onGenerate={() => handleGenerate(InsightType.Commentary)}
            />
            <InsightCard 
                title="Underperformance Analysis"
                type={InsightType.Underperformance}
                content={underperformance}
                onGenerate={() => handleGenerate(InsightType.Underperformance)}
            />
             <InsightCard 
                title="Client Actionables"
                type={InsightType.Actionables}
                content={actionables}
                onGenerate={() => handleGenerate(InsightType.Actionables)}
            />
       </div>
    </div>
  );
};

export default GeminiInsights;