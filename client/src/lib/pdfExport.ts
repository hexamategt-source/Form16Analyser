import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import type { TaxCalculation, ExtractedData, AdditionalInputs } from '@shared/schema';

export interface ExportData {
  calculation: TaxCalculation;
  extractedData: ExtractedData;
  additionalInputs: AdditionalInputs;
}

// Helper function to format currency
const formatCurrency = (amount: number): string => {
  return `₹${Math.abs(amount).toLocaleString()}`;
};

// Helper function to format date
const formatDate = (): string => {
  return new Date().toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

export async function generateTaxCalculationPDF(data: ExportData): Promise<void> {
  try {
    const { calculation, extractedData, additionalInputs } = data;
    
    // Create a new PDF document
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    // Set up document properties
    pdf.setProperties({
      title: 'Form 16 Tax Analysis Report',
      subject: 'Tax Calculation Results',
      author: 'Form 16 Tax Assistant',
      creator: 'Form 16 Tax Assistant'
    });

    // Page dimensions
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 20;
    const contentWidth = pageWidth - (margin * 2);
    let yPosition = margin;

    // Helper function to add text with line breaks
    const addText = (text: string, x: number, y: number, maxWidth?: number): number => {
      if (maxWidth) {
        const lines = pdf.splitTextToSize(text, maxWidth);
        pdf.text(lines, x, y);
        return y + (lines.length * 5);
      } else {
        pdf.text(text, x, y);
        return y + 5;
      }
    };

    // Header Section
    pdf.setFillColor(59, 130, 246); // Blue color
    pdf.rect(0, 0, pageWidth, 30, 'F');
    
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(20);
    pdf.setFont('helvetica', 'bold');
    yPosition = 20;
    pdf.text('Form 16 Tax Analysis Report', margin, yPosition);
    
    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'normal');
    yPosition = 26;
    pdf.text(`Generated on ${formatDate()}`, margin, yPosition);

    // Reset text color for body
    pdf.setTextColor(0, 0, 0);
    yPosition = 45;

    // Summary Section
    pdf.setFontSize(16);
    pdf.setFont('helvetica', 'bold');
    yPosition = addText('Tax Calculation Summary', margin, yPosition);
    yPosition += 5;

    // Recommendation Box
    pdf.setFillColor(240, 253, 244); // Light green
    pdf.rect(margin, yPosition, contentWidth, 25, 'F');
    pdf.setDrawColor(34, 197, 94); // Green border
    pdf.rect(margin, yPosition, contentWidth, 25, 'S');
    
    pdf.setFontSize(14);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(22, 163, 74); // Green text
    yPosition = addText(`Recommended: ${calculation.recommendedRegime.toUpperCase()} Tax Regime`, margin + 5, yPosition + 8);
    
    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'normal');
    yPosition = addText(`Potential Savings: ${formatCurrency(calculation.savings)}`, margin + 5, yPosition + 2);
    yPosition += 15;

    // Reset text color
    pdf.setTextColor(0, 0, 0);
    yPosition += 10;

    // Income Details Section
    pdf.setFontSize(14);
    pdf.setFont('helvetica', 'bold');
    yPosition = addText('Income Details', margin, yPosition);
    yPosition += 5;

    pdf.setFontSize(11);
    pdf.setFont('helvetica', 'normal');
    const incomeData = [
      ['Gross Salary', formatCurrency(extractedData.grossSalary)],
      ['Basic Salary', formatCurrency(extractedData.basicSalary)],
      ['Other Income', formatCurrency(extractedData.otherIncome)],
      ['Allowances/Exemptions', formatCurrency(extractedData.allowances)],
      ['TDS Deducted', formatCurrency(extractedData.tdsDeducted)]
    ];

    incomeData.forEach(([label, value]) => {
      pdf.text(`${label}:`, margin, yPosition);
      pdf.text(value, margin + 80, yPosition);
      yPosition += 6;
    });

    yPosition += 5;

    // Deductions Section
    pdf.setFontSize(14);
    pdf.setFont('helvetica', 'bold');
    yPosition = addText('Deductions & Investments', margin, yPosition);
    yPosition += 5;

    pdf.setFontSize(11);
    pdf.setFont('helvetica', 'normal');
    const deductionData = [
      ['Section 80C (Form 16)', formatCurrency(extractedData.section80CDeductions)],
      ['Additional 80C Investments', formatCurrency(additionalInputs.additional80C)],
      ['Standard Deduction', formatCurrency(extractedData.standardDeduction)],
      ['Home Loan Interest', formatCurrency(additionalInputs.homeLoanInterest)],
      ['Employee NPS (80CCD 1B)', formatCurrency(additionalInputs.employeeNpsContributions)],
      ['Employer NPS (80CCD 2)', formatCurrency(additionalInputs.employerNpsContributions)],
      ['Medical Insurance (80D)', formatCurrency(additionalInputs.medicalInsurance)],
      ['Other 80D Deductions', formatCurrency(additionalInputs.section80D)],
      ['Donations (80G)', formatCurrency(additionalInputs.section80G)]
    ];

    deductionData.forEach(([label, value]) => {
      if (parseInt(value.replace(/[^\d]/g, '')) > 0) {
        pdf.text(`${label}:`, margin, yPosition);
        pdf.text(value, margin + 80, yPosition);
        yPosition += 6;
      }
    });

    // Check if we need a new page
    if (yPosition > pageHeight - 80) {
      pdf.addPage();
      yPosition = margin;
    }

    yPosition += 10;

    // Tax Calculation Results
    pdf.setFontSize(14);
    pdf.setFont('helvetica', 'bold');
    yPosition = addText('Tax Calculation Results', margin, yPosition);
    yPosition += 5;

    // Old Regime Results
    pdf.setFillColor(240, 253, 244); // Light green
    pdf.rect(margin, yPosition, contentWidth/2 - 5, 40, 'F');
    pdf.setDrawColor(34, 197, 94);
    pdf.rect(margin, yPosition, contentWidth/2 - 5, 40, 'S');

    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'bold');
    yPosition = addText('Old Tax Regime', margin + 5, yPosition + 8);
    
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'normal');
    yPosition = addText(`Taxable Income: ${formatCurrency(calculation.oldRegime.taxableIncome)}`, margin + 5, yPosition + 2);
    yPosition = addText(`Tax Payable: ${formatCurrency(calculation.oldRegime.taxPayable)}`, margin + 5, yPosition + 2);
    yPosition = addText(`${calculation.oldRegime.isRefund ? 'Refund' : 'Tax Due'}: ${formatCurrency(calculation.oldRegime.afterTDS)}`, margin + 5, yPosition + 2);

    // New Regime Results
    pdf.setFillColor(254, 243, 199); // Light amber
    pdf.rect(margin + contentWidth/2 + 5, yPosition - 25, contentWidth/2 - 5, 40, 'F');
    pdf.setDrawColor(251, 191, 36);
    pdf.rect(margin + contentWidth/2 + 5, yPosition - 25, contentWidth/2 - 5, 40, 'S');

    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'bold');
    addText('New Tax Regime', margin + contentWidth/2 + 10, yPosition - 17);
    
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'normal');
    addText(`Taxable Income: ${formatCurrency(calculation.newRegime.taxableIncome)}`, margin + contentWidth/2 + 10, yPosition - 13);
    addText(`Tax Payable: ${formatCurrency(calculation.newRegime.taxPayable)}`, margin + contentWidth/2 + 10, yPosition - 11);
    addText(`${calculation.newRegime.isRefund ? 'Refund' : 'Tax Due'}: ${formatCurrency(calculation.newRegime.afterTDS)}`, margin + contentWidth/2 + 10, yPosition - 9);

    yPosition += 25;

    // Footer
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'italic');
    pdf.setTextColor(128, 128, 128);
    pdf.text('Generated by Form 16 Tax Assistant | For informational purposes only', margin, pageHeight - 10);
    pdf.text('Please consult a tax professional for official advice', margin, pageHeight - 6);

    // Save the PDF
    const fileName = `tax-analysis-${new Date().toISOString().split('T')[0]}.pdf`;
    pdf.save(fileName);

  } catch (error) {
    console.error('Error generating PDF:', error);
    throw new Error('Failed to generate PDF report');
  }
}

export async function exportDashboardAsPDF(elementId: string): Promise<void> {
  try {
    const element = document.getElementById(elementId);
    if (!element) {
      throw new Error('Element not found for PDF export');
    }

    // Capture the element as canvas
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff'
    });

    // Create PDF with the captured image
    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });

    const imgData = canvas.toDataURL('image/png');
    const imgWidth = pdf.internal.pageSize.getWidth() - 20;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    pdf.addImage(imgData, 'PNG', 10, 10, imgWidth, imgHeight);
    
    // Add header
    pdf.setFontSize(16);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Tax Analysis Dashboard', 10, 8);
    
    const fileName = `tax-dashboard-${new Date().toISOString().split('T')[0]}.pdf`;
    pdf.save(fileName);

  } catch (error) {
    console.error('Error exporting dashboard:', error);
    throw new Error('Failed to export dashboard as PDF');
  }
}