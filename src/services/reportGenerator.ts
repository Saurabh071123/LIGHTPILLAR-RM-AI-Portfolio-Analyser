import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import html2canvas from 'html2canvas';
import { PortfolioData } from '../types';

export const generatePdfReport = async (
    portfolioData: PortfolioData,
    commentary: string,
    underperformance: string,
    actionables: string
): Promise<void> => {
    const doc = new jsPDF({ orientation: 'landscape' });
    let yPos = 20;

    // 1. Title
    doc.setFontSize(22);
    doc.text("LIGHTPILLAR RM Portfolio AI Analyser", 148, yPos, { align: 'center' }); // Centered for landscape
    yPos += 8;
    doc.setFontSize(14);
    doc.text("Client Portfolio Report", 148, yPos, { align: 'center' });
    yPos += 6;
    doc.setFontSize(10);
    doc.setTextColor(150);
    doc.text(`Generated on: ${new Date().toLocaleDateString('en-IN')}`, 148, yPos, { align: 'center' });
    yPos += 15;
    doc.setTextColor(0);

    // 2. Portfolio Summary Table
    doc.setFontSize(16);
    doc.text("Portfolio Summary", 14, yPos);
    yPos += 6;

    const formatCurrencyForPdf = (val: number) => `INR ${val.toLocaleString('en-IN', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    })}`;
    
    autoTable(doc, {
        startY: yPos,
        body: [
            ['Invested Value', formatCurrencyForPdf(portfolioData.totalInvested)],
            ['Current Value', formatCurrencyForPdf(portfolioData.totalCurrentValue)],
            ['Absolute Growth', `${formatCurrencyForPdf(portfolioData.absoluteGrowth)} (${portfolioData.absoluteGrowthPercentage.toFixed(2)}%)`],
            ['Overall Portfolio XIRR', `${portfolioData.overallXIRR.toFixed(2)}%`]
        ],
        theme: 'grid',
        styles: { fontSize: 10 },
        headStyles: { fillColor: [75, 85, 99] },
    });

    yPos = (doc as any).lastAutoTable.finalY + 15;

    // 3. Asset Allocation Chart
    doc.setFontSize(16);
    doc.text("Asset Allocation", 14, yPos);
    yPos += 6;

    const chartElement = document.getElementById('allocation-chart-container');
    if (chartElement) {
        try {
            const canvas = await html2canvas(chartElement, { backgroundColor: '#ffffff' });
            const imgData = canvas.toDataURL('image/png');
            const imgProps = doc.getImageProperties(imgData);
            const pdfWidth = doc.internal.pageSize.getWidth();
            // In landscape, we can make the chart smaller relative to width as it's not the main content.
            const chartWidth = pdfWidth * 0.4;
            const chartHeight = (imgProps.height * chartWidth) / imgProps.width;
            const chartX = (pdfWidth / 2) - (chartWidth / 2); // Center chart
            doc.addImage(imgData, 'PNG', chartX, yPos, chartWidth, chartHeight);
            yPos += chartHeight + 10;
        } catch (e) {
            console.error("html2canvas error:", e);
            doc.setFontSize(10).text("Error generating chart image.", 14, yPos);
            yPos += 10;
        }
    } else {
        doc.setFontSize(10).text("Chart element not found.", 14, yPos);
        yPos += 10;
    }
    
    if (yPos > 180) { // Check for page break in landscape
        doc.addPage();
        yPos = 20;
    }

    // 4. Scheme Details Table
    doc.setFontSize(16);
    doc.text("Scheme-wise Details", 14, yPos);
    yPos += 6;

    const formatHoldingPeriod = (days: number): string => {
        const years = Math.floor(days / 365);
        const months = Math.floor((days % 365) / 30);
        return `${years}y ${months}m`;
    };

    const tableHeaders = ["Scheme Name", "Category", "Holding Period", "Invested", "Current", "Growth %", "XIRR %"];
    const tableBody = portfolioData.schemes.map(s => {
        const growth = s.currentValue - s.investedValue;
        const growthPercentage = s.investedValue !== 0 ? (growth / s.investedValue) * 100 : 0;
        return [
            s.schemeName,
            s.category,
            formatHoldingPeriod(s.daysInvested),
            formatCurrencyForPdf(s.investedValue),
            formatCurrencyForPdf(s.currentValue),
            `${growthPercentage.toFixed(2)}%`,
            `${s.xirr.toFixed(2)}%`
        ];
    });

    autoTable(doc, {
        startY: yPos,
        head: [tableHeaders],
        body: tableBody,
        theme: 'striped',
        headStyles: { fillColor: [29, 78, 216] }, // indigo-600
        styles: { fontSize: 8, cellPadding: 2 },
        columnStyles: {
            0: { cellWidth: 80 }, // Wider for scheme name in landscape
            3: { halign: 'right' },
            4: { halign: 'right' },
            5: { halign: 'right' },
            6: { halign: 'right' },
        }
    });
    
    yPos = (doc as any).lastAutoTable.finalY + 15;

    // 5. AI Insights Section
    const addInsightSection = (title: string, content: string) => {
        if (!content) {
            content = "This section was not generated.";
        }
        if (yPos > 170) { // Check for page break with margin
            doc.addPage();
            yPos = 20;
        }
        doc.setFontSize(16);
        doc.setTextColor(29, 78, 216);
        doc.text(title, 14, yPos);
        yPos += 8;
        doc.setTextColor(0);
        doc.setFontSize(10);
        // Wider text area for landscape
        const splitText = doc.splitTextToSize(content, doc.internal.pageSize.width - 28);
        doc.text(splitText, 14, yPos);
        yPos += (splitText.length * 5) + 10; // estimate new position
    };

    addInsightSection("AI Insights: Market Commentary", commentary);
    addInsightSection("AI Insights: Underperformance Analysis", underperformance);
    addInsightSection("AI Insights: Client Actionables", actionables);

    // Save the PDF
    doc.save(`LIGHTPILLAR_Portfolio_Report_${new Date().toISOString().split('T')[0]}.pdf`);
};