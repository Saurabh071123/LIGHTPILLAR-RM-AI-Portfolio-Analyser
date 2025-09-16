export interface BenchmarkReturns {
  '1Y': number | null;
  '3Y': number | null;
  '5Y': number | null;
  '10Y': number | null;
}

export interface Scheme {
  // From CSV
  schemeName: string;
  folioNumber: string;
  investmentDate: string;
  daysInvested: number;
  balanceUnits: number;
  averageCost: number;
  investedValue: number;
  nav: number;
  currentValue: number;
  absoluteReturnPercent: number;
  xirr: number;
  
  // Enriched by AI
  category: string;
  benchmarkName: string;
  benchmarkReturns: BenchmarkReturns;
}

// Used for initial parsing before enrichment. Captures the full CSV row.
export interface SchemeInput {
  // Scheme-specific data
  schemeName: string;
  folioNumber: string;
  investmentDate: string;
  daysInvested: number;
  balanceUnits: number;
  averageCost: number;
  investedValue: number;
  nav: number;
  currentValue: number;
  absoluteReturnPercent: number;
  xirr: number;
  // Portfolio-level data (repeated on each row in CSV)
  portfolioAbsoluteGrowthPercent: number;
  portfolioXIRR: number;
}


export interface PortfolioData {
  schemes: Scheme[];
  totalInvested: number;
  totalCurrentValue: number;
  absoluteGrowth: number;
  absoluteGrowthPercentage: number;
  overallXIRR: number;
}

// FIX: Add an index signature to the AllocationData interface. This is required by the `recharts`
// library's Pie component, which expects its `data` prop to be an array of objects that can be
// indexed by a string key, resolving the error in `components/AllocationChart.tsx`.
export interface AllocationData {
  name: string;
  value: number;
  [key: string]: any;
}