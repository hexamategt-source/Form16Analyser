import * as Tesseract from 'tesseract.js';
import * as pdfjsLib from 'pdfjs-dist';
import type { ExtractedData } from '@shared/schema';

// Set up PDF.js worker - use jsdelivr CDN for better reliability
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.js`;

export async function extractTextFromImage(file: File): Promise<string> {
  try {
    const result = await Tesseract.recognize(file, 'eng', {
      logger: (m: any) => console.log(m)
    });
    return result.data.text;
  } catch (error) {
    console.error('OCR Error:', error);
    throw new Error('Failed to extract text from image');
  }
}

export async function extractTextFromPDF(file: File): Promise<string> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
    let fullText = '';

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item: any) => item.str)
        .join(' ');
      fullText += pageText + '\n';
    }

    return fullText;
  } catch (error) {
    console.error('PDF Extraction Error:', error);
    throw new Error('Failed to extract text from PDF');
  }
}

export function parseFinancialData(text: string): ExtractedData {
  // Improved regex patterns for extracting financial data
  const patterns = {
    grossSalary: /(?:gross\s*salary|total\s*income)[\s:]*₹?\s*([0-9,]+)/i,
    basicSalary: /(?:basic\s*salary)[\s:]*₹?\s*([0-9,]+)/i,
    tdsDeducted: /(?:tax\s*deducted.*?|tds)[\s:]*₹?\s*([0-9,]+)/i,
    section80C: /(?:80c|section\s*80c)[\s:]*₹?\s*([0-9,]+)/i,
    standardDeduction: /(?:standard\s*deduction)[\s:]*₹?\s*([0-9,]+)/i,
    allowances: /(?:allowance|exemption)[\s:]*₹?\s*([0-9,]+)/i,
    hra: /(?:hra|house\s*rent\s*allowance)[\s:]*₹?\s*([0-9,]+)/i,
  };

  const extractAmount = (pattern: RegExp): number => {
    const match = text.match(pattern);
    if (match && match[1]) {
      return parseInt(match[1].replace(/,/g, '')) || 0;
    }
    return 0;
  };

  return {
    grossSalary: extractAmount(patterns.grossSalary),
    basicSalary: extractAmount(patterns.basicSalary), // Now extracted from document
    tdsDeducted: extractAmount(patterns.tdsDeducted),
    section80CDeductions: extractAmount(patterns.section80C),
    standardDeduction: extractAmount(patterns.standardDeduction) || 50000, // Default standard deduction
    allowances: extractAmount(patterns.allowances) || extractAmount(patterns.hra), // Use HRA if allowances not found
    otherIncome: 0,
  };
}

export async function processFile(file: File): Promise<{ text: string; data: ExtractedData }> {
  let text: string;

  if (file.type === 'application/pdf') {
    text = await extractTextFromPDF(file);
  } else if (file.type.startsWith('image/')) {
    text = await extractTextFromImage(file);
  } else {
    throw new Error('Unsupported file type. Please upload a PDF or image file.');
  }

  const data = parseFinancialData(text);
  return { text, data };
}
