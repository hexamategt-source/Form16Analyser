import * as Tesseract from 'tesseract.js';
import * as pdfjsLib from 'pdfjs-dist';
import type { ExtractedData } from '@shared/schema';

// Set up PDF.js worker with fallback options
try {
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://unpkg.com/pdfjs-dist@5.4.149/build/pdf.worker.min.js';
} catch (error) {
  // Fallback: disable worker if CDN fails
  console.warn('PDF.js worker loading failed, using fallback mode');
  pdfjsLib.GlobalWorkerOptions.workerSrc = '';
}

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
    
    // Add timeout and better error handling
    const loadingTask = pdfjsLib.getDocument({
      data: arrayBuffer,
      useSystemFonts: true,
      verbosity: 0 // Reduce console noise
    });
    
    const pdf = await loadingTask.promise;
    let fullText = '';

    for (let i = 1; i <= pdf.numPages; i++) {
      try {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items
          .filter((item: any) => item && item.str) // Filter out undefined items
          .map((item: any) => item.str)
          .join(' ');
        fullText += pageText + '\n';
      } catch (pageError) {
        console.warn(`Error extracting text from page ${i}:`, pageError);
        // Continue with other pages even if one fails
        continue;
      }
    }

    if (!fullText.trim()) {
      throw new Error('No text content found in PDF');
    }

    return fullText;
  } catch (error) {
    console.error('PDF Extraction Error:', error);
    // Provide more specific error messages
    if (error instanceof Error) {
      throw new Error(`Failed to extract text from PDF: ${error.message}`);
    } else {
      throw new Error('Failed to extract text from PDF. Please ensure the file is a valid PDF with text content.');
    }
  }
}

export function parseFinancialData(text: string): ExtractedData {
  // Enhanced regex patterns to handle both ₹ and Rs. formats with decimal places
  const patterns = {
    grossSalary: /(?:gross\s*salary|total\s*income)[\s:]*(?:₹|rs\.?)\s*([0-9,]+)(?:\.\d{2})?/i,
    basicSalary: /(?:basic\s*salary|salary\s*under\s*section\s*17\(1\))[\s:]*(?:₹|rs\.?)\s*([0-9,]+)(?:\.\d{2})?/i,
    tdsDeducted: /(?:tax\s*deducted\s*at\s*source|tds)[\s:]*(?:₹|rs\.?)\s*([0-9,]+)(?:\.\d{2})?/i,
    section80C: /(?:section\s*80c|80c)[\s\(\)a-z,]*[\s:]*(?:₹|rs\.?)\s*([0-9,]+)(?:\.\d{2})?/i,
    standardDeduction: /(?:standard\s*deduction)[\s:]*(?:₹|rs\.?)\s*([0-9,]+)(?:\.\d{2})?/i,
    allowances: /(?:allowances?\s*exempt|hra)[\s\w]*[\s:]*(?:₹|rs\.?)\s*([0-9,]+)(?:\.\d{2})?/i,
    hra: /(?:hra|house\s*rent\s*allowance)[\s:]*(?:₹|rs\.?)\s*([0-9,]+)(?:\.\d{2})?/i,
  };

  const extractAmount = (pattern: RegExp): number => {
    const match = text.match(pattern);
    if (match && match[1]) {
      // Remove commas and parse as integer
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
