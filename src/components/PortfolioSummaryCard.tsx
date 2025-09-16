import React from 'react';

interface PortfolioSummaryCardProps {
  title: string;
  value: number;
  isCurrency?: boolean;
  isPercentage?: boolean;
  growth?: number;
}

const PortfolioSummaryCard: React.FC<PortfolioSummaryCardProps> = ({
  title,
  value,
  isCurrency = false,
  isPercentage = false,
  growth,
}) => {
  const formatValue = (val: number) => {
    if (isCurrency) {
      return val.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      });
    }
    if (isPercentage) {
      return `${val.toFixed(2)}%`;
    }
    return val.toString();
  };

  const growthColor = growth === undefined ? '' : growth >= 0 ? 'text-green-600' : 'text-red-600';

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <h4 className="text-sm font-medium text-gray-500">{title}</h4>
      <div className="mt-2 flex items-baseline">
        <p className="text-2xl font-bold text-gray-900">{formatValue(value)}</p>
        {growth !== undefined && (
          <p className={`ml-2 text-sm font-semibold ${growthColor}`}>
             ({growth >= 0 ? '+' : ''}{growth.toFixed(2)}%)
          </p>
        )}
      </div>
    </div>
  );
};

export default PortfolioSummaryCard;