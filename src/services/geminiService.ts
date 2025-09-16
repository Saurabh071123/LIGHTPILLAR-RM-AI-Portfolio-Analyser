import { GoogleGenAI, Type } from "@google/genai";
import { PortfolioData, Scheme, SchemeInput, BenchmarkReturns } from '../types';

const API_KEY = import.meta.env.VITE_API_KEY;

if (!API_KEY) {
    throw new Error("VITE_API_KEY environment variable not set. Please add it to your environment variables.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const model = 'gemini-2.5-flash';

const getRelevantBenchmarkReturn = (scheme: Scheme): { period: string; value: number | null } => {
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

export const enrichSchemeData = async (schemes: SchemeInput[]): Promise<Scheme[]> => {
    const prompt = `
        You are a financial data analyst specializing in Indian mutual funds. For the following list of schemes, provide their official AMFI-prescribed category, their standard benchmark index, and the benchmark's approximate Trailing Total Return (TRI) for 1-year, 3-year, 5-year, and 10-year periods as of the most recent data available.

        Input Schemes:
        ${JSON.stringify(schemes.map(s => ({ schemeName: s.schemeName })))}

        Provide the returns as annualized percentages. If a specific return period is not available (e.g., a 10-year return for a newer index), return 0 for that specific period. If you cannot find any data for a fund, return "N/A" for category and benchmark name, and 0 for all returns for that specific scheme.
    `;

    try {
        const response = await ai.models.generateContent({
            model,
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        enrichedData: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    schemeName: { type: Type.STRING },
                                    category: { type: Type.STRING },
                                    benchmarkName: { type: Type.STRING },
                                    benchmarkReturns: {
                                        type: Type.OBJECT,
                                        properties: {
                                            "1Y": { type: Type.NUMBER, description: "1 Year Annualized Return" },
                                            "3Y": { type: Type.NUMBER, description: "3 Year Annualized Return" },
                                            "5Y": { type: Type.NUMBER, description: "5 Year Annualized Return" },
                                            "10Y": { type: Type.NUMBER, description: "10 Year Annualized Return" },
                                        }
                                    },
                                },
                            },
                        },
                    },
                },
            },
        });

        const resultJson = JSON.parse(response.text);
        const enrichedMap = new Map<string, { category: string; benchmarkName: string; benchmarkReturns: BenchmarkReturns }>();
        
        if (resultJson.enrichedData && Array.isArray(resultJson.enrichedData)) {
            for (const item of resultJson.enrichedData) {
                enrichedMap.set(item.schemeName, {
                    category: item.category,
                    benchmarkName: item.benchmarkName,
                    benchmarkReturns: {
                        '1Y': item.benchmarkReturns['1Y'] || null,
                        '3Y': item.benchmarkReturns['3Y'] || null,
                        '5Y': item.benchmarkReturns['5Y'] || null,
                        '10Y': item.benchmarkReturns['10Y'] || null,
                    },
                });
            }
        } else {
             throw new Error("Invalid format received from enrichment API.");
        }

        return schemes.map(scheme => {
            const enrichedData = enrichedMap.get(scheme.schemeName);
            const defaultReturns = { '1Y': null, '3Y': null, '5Y': null, '10Y': null };
            return {
                ...scheme,
                category: enrichedData?.category || 'N/A',
                benchmarkName: enrichedData?.benchmarkName || 'N/A',
                benchmarkReturns: enrichedData?.benchmarkReturns || defaultReturns,
            };
        });

    } catch (error) {
        console.error("Error enriching schemes data:", error);
        // In case of error, return original schemes with placeholder data
        return schemes.map(scheme => ({
             ...scheme,
             category: 'Error',
             benchmarkName: 'Error fetching',
             benchmarkReturns: { '1Y': null, '3Y': null, '5Y': null, '10Y': null }
        }));
    }
};


export const generateMarketCommentary = async (portfolioData: PortfolioData): Promise<string> => {
    const allocationSummary = portfolioData.schemes.reduce((acc, scheme) => {
        acc[scheme.category] = (acc[scheme.category] || 0) + scheme.currentValue;
        return acc;
    }, {} as Record<string, number>);

    const allocationPercentage = Object.entries(allocationSummary).map(([category, value]) => {
        return `${category}: ${(value / portfolioData.totalCurrentValue * 100).toFixed(2)}%`;
    }).join(', ');

    const prompt = `
        You are an expert wealth management analyst providing a portfolio commentary for a client.
        The client's portfolio has a total current value of ${portfolioData.totalCurrentValue.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}.
        The asset allocation is as follows: ${allocationPercentage}.
        
        Please generate a professional market commentary that covers:
        1. The rationale for the current portfolio structure.
        2. Insights based on current market conditions (mentioning valuations, key geo-political events, Indian government focus areas, and global FII/FPI money flows).
        3. The outlook for the categories the client is invested in.

        Keep the tone reassuring, expert, and clear. Format the output in well-structured paragraphs.
    `;

    try {
        const response = await ai.models.generateContent({
            model,
            contents: prompt,
        });
        return response.text;
    } catch (error) {
        console.error("Error generating market commentary:", error);
        return "An error occurred while generating the market commentary. Please try again.";
    }
};

export const generateUnderperformanceAnalysis = async (portfolioData: PortfolioData): Promise<string> => {
    const underperformingSchemes = portfolioData.schemes.filter(s => {
        const relevantBenchmark = getRelevantBenchmarkReturn(s);
        return relevantBenchmark.value !== null && s.xirr < relevantBenchmark.value;
    });

    if(underperformingSchemes.length === 0) {
        return "No significant underperformance detected in the portfolio relative to the most relevant benchmarks for the investment duration. The selected schemes are performing as expected.";
    }

    const schemesInfo = underperformingSchemes.map(s => {
        const relevantBenchmark = getRelevantBenchmarkReturn(s);
        return `- ${s.schemeName} (${s.category}): Return (XIRR) is ${s.xirr.toFixed(2)}% vs. Benchmark (${s.benchmarkName}) ${relevantBenchmark.period} return of ${relevantBenchmark.value?.toFixed(2)}%`;
    }).join('\n');

    const prompt = `
        You are a mutual fund expert analyzing scheme performance for a client's portfolio.
        The following schemes are underperforming their most relevant time-period benchmarks:
        ${schemesInfo}

        For each scheme, provide a concise and plausible rationale for the underperformance. Consider factors like:
        - The investment duration and which benchmark period is being compared.
        - Recent market trends or sector rotation.
        - The fund's specific investment style (e.g., value, growth).
        - Any known issues with the fund manager or strategy.

        Finally, give a concluding summary on whether this underperformance warrants immediate action or if a 'watch and wait' approach is advisable.
        Structure the output with a heading for each scheme followed by the analysis.
    `;

    try {
        const response = await ai.models.generateContent({
            model,
            contents: prompt,
        });
        return response.text;
    } catch (error) {
        console.error("Error generating underperformance analysis:", error);
        return "An error occurred while generating the underperformance analysis. Please try again.";
    }
};


export const generateActionables = async (portfolioData: PortfolioData): Promise<string> => {
     const portfolioSummary = `
        Total Invested: ${portfolioData.totalInvested.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
        Current Value: ${portfolioData.totalCurrentValue.toLocaleString('en-IN', { style: 'currency', 'currency': 'INR' })}
        Overall XIRR: ${portfolioData.overallXIRR.toFixed(2)}%
        Schemes:
        ${portfolioData.schemes.map(s => {
            const relevantBenchmark = getRelevantBenchmarkReturn(s);
            return `${s.schemeName} (Category: ${s.category}, XIRR: ${s.xirr.toFixed(2)}%, Relevant Benchmark (${relevantBenchmark.period}): ${relevantBenchmark.value !== null ? relevantBenchmark.value.toFixed(2) : 'N/A'}%)`;
        }).join('\n')}
    `;
    
    const prompt = `
        You are a seasoned financial advisor. Based on the following portfolio snapshot, provide clear and actionable recommendations for the client.
        
        Portfolio Snapshot:
        ${portfolioSummary}

        Your recommendations should be presented as a bulleted list. For each point, suggest an action (e.g., 'Hold', 'Continue SIP', 'Review for potential switch', 'Consider booking partial profits') and provide a brief, easy-to-understand justification.
        The goal is to help the client understand the next steps for managing their investments effectively. Be balanced and avoid aggressive recommendations unless there's a strong reason.
    `;

    try {
        const response = await ai.models.generateContent({
            model,
            contents: prompt,
        });
        return response.text;
    } catch (error) {
        console.error("Error generating actionables:", error);
        return "An error occurred while generating actionables. Please try again.";
    }
};