import React from 'react';
import { Scheme } from '../types';

interface SchemeTableProps {
  schemes: Scheme[];
}

const formatHoldingPeriod = (days: number): string => {
    if (days < 0) return 'N/A';
    const years = Math.floor(days / 365);
    const months = Math.floor((days % 365) / 30);
    if(years === 0 && months === 0) return "< 1 month";
    return `${years}y ${months}m`;
};

const getRelevantBenchmark = (scheme: Scheme): { period: keyof Scheme['benchmarkReturns']; value: number | null } => {
    const yearsInvested = scheme.daysInvested / 365;
    if (yearsInvested >= 7.5 && scheme.benchmarkReturns['10Y'] !== null) {
        return { period: '10Y', value: scheme.benchmarkReturns['10Y'] };
    }
    if (yearsInvested >= 4 && scheme.benchmarkReturns['5Y'] !== null) {
        return { period: '5Y', value: scheme.benchmarkReturns['5Y'] };
    }
    if (yearsInvested >= 1.5 && scheme.benchmarkReturns['3Y'] !== null) {
        return { period: '3Y', value: scheme.benchmarkReturns['3Y'] };
    }
    return { period: '1Y', value: scheme.benchmarkReturns['1Y'] };
};


const SchemeTable: React.FC<SchemeTableProps> = ({ schemes }) => {
  const formatCurrency = (value: number) => 
    value.toLocaleString('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    });

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Scheme Name</th>
            <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
            <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Holding Period</th>
            <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Invested</th>
            <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Current</th>
            <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Growth %</th>
            <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">XIRR %</th>
            <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Benchmark Returns (Ann. %)</th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {schemes.map((scheme, index) => {
            const growth = scheme.currentValue - scheme.investedValue;
            const growthPercentage = scheme.investedValue !== 0 ? (growth / scheme.investedValue) * 100 : 0;
            const hasValidBenchmark = scheme.benchmarkName && scheme.benchmarkName !== 'N/A' && scheme.benchmarkName !== 'Error fetching';
            
            const relevantBenchmark = getRelevantBenchmark(scheme);
            const xirrColor = relevantBenchmark.value === null || scheme.xirr < relevantBenchmark.value ? 'text-red-600' : 'text-green-600';
            
            return (
              <tr key={index} className="hover:bg-gray-50">
                <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    <div>{scheme.schemeName}</div>
                    {hasValidBenchmark && <div className="text-xs text-gray-400">{scheme.benchmarkName}</div>}
                </td>
                <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">{scheme.category}</td>
                <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">{formatHoldingPeriod(scheme.daysInvested)}</td>
                <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 text-right">{formatCurrency(scheme.investedValue)}</td>
                <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 text-right">{formatCurrency(scheme.currentValue)}</td>
                <td className={`px-4 py-4 whitespace-nowrap text-sm text-right font-semibold ${growth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {growthPercentage.toFixed(2)}%
                </td>
                <td className={`px-4 py-4 whitespace-nowrap text-sm font-semibold text-right ${xirrColor}`}>
                  {scheme.xirr.toFixed(2)}%
                </td>
                <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 text-right">
                    {hasValidBenchmark ? (
                      <div className="text-xs">
                        {Object.entries(scheme.benchmarkReturns).map(([period, value]) => (
                           <div key={period} className={relevantBenchmark.period === period ? 'font-bold text-gray-800' : ''}>
                              {period}: {value !== null ? `${value.toFixed(2)}%` : 'N/A'}
                           </div>
                        ))}
                      </div>
                    ) : 'N/A'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default SchemeTable;