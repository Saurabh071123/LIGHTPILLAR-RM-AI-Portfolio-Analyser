import React from 'react';
import { PortfolioData } from '../types';
import PortfolioSummaryCard from './PortfolioSummaryCard';
import AllocationChart from './AllocationChart';
import SchemeTable from './SchemeTable';
import GeminiInsights from './GeminiInsights';
import { ChartPieIcon, TableCellsIcon, SparklesIcon } from './icons';


interface DashboardProps {
  portfolioData: PortfolioData;
  commentary: string;
  setCommentary: (value: string) => void;
  underperformance: string;
  setUnderperformance: (value: string) => void;
  actionables: string;
  setActionables: (value: string) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ 
    portfolioData,
    commentary,
    setCommentary,
    underperformance,
    setUnderperformance,
    actionables,
    setActionables
}) => {
  const { totalInvested, totalCurrentValue, absoluteGrowth, absoluteGrowthPercentage, overallXIRR } = portfolioData;

  const allocationData = portfolioData.schemes.reduce((acc, scheme) => {
    const existingCategory = acc.find(item => item.name === scheme.category);
    if (existingCategory) {
      existingCategory.value += scheme.currentValue;
    } else {
      acc.push({ name: scheme.category, value: scheme.currentValue });
    }
    return acc;
  }, [] as { name: string; value: number }[]);

  return (
    <div className="space-y-8">
      {/* Portfolio Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <PortfolioSummaryCard
          title="Invested Value"
          value={totalInvested}
          isCurrency={true}
        />
        <PortfolioSummaryCard
          title="Current Value"
          value={totalCurrentValue}
          isCurrency={true}
        />
        <PortfolioSummaryCard
          title="Absolute Growth"
          value={absoluteGrowth}
          isCurrency={true}
          growth={absoluteGrowthPercentage}
        />
        <PortfolioSummaryCard
          title="Overall Portfolio XIRR"
          value={overallXIRR}
          isPercentage={true}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Asset Allocation & Scheme Details */}
        <div className="lg:col-span-2 space-y-8">
            <div className="bg-white p-6 rounded-lg shadow-md">
                <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
                  <TableCellsIcon />
                  <span className="ml-2">Scheme-wise Details</span>
                </h3>
                <SchemeTable schemes={portfolioData.schemes} />
            </div>
        </div>
        {/* Added ID to this container for PDF generation */}
        <div id="allocation-chart-container" className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
              <ChartPieIcon />
              <span className="ml-2">Asset Allocation</span>
            </h3>
            <AllocationChart data={allocationData} />
        </div>
      </div>
      
      {/* Gemini AI Insights */}
       <div className="bg-white p-6 rounded-lg shadow-md">
         <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
           <SparklesIcon />
           <span className="ml-2">AI-Powered Insights & Commentary</span>
        </h3>
        <GeminiInsights 
            portfolioData={portfolioData}
            commentary={commentary}
            setCommentary={setCommentary}
            underperformance={underperformance}
            setUnderperformance={setUnderperformance}
            actionables={actionables}
            setActionables={setActionables}
        />
      </div>
    </div>
  );
};

export default Dashboard;