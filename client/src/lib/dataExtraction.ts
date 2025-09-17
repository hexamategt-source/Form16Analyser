import * as Tesseract from 'tesseract.js';
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import PdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?worker';
import type { ExtractedData } from '@shared/schema';

// Set up PDF.js worker properly - use bundled worker instead of CDN
GlobalWorkerOptions.workerPort = new PdfWorker();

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
    
    // Use proper PDF.js setup with Uint8Array and no unsupported options
    const pdf = await getDocument({ 
      data: new Uint8Array(arrayBuffer),
      verbosity: 0 
    }).promise;
    
    let fullText = '';

    for (let i = 1; i <= pdf.numPages; i++) {
      try {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items
          .filter((item: any) => item && item.str)
          .map((item: any) => item.str)
          .join(' ');
        fullText += pageText + '\n';
      } catch (pageError) {
        console.warn(`Error extracting text from page ${i}:`, pageError);
        continue;
      }
    }

    if (!fullText.trim()) {
      console.warn('No text extracted from PDF, may need OCR fallback');
      throw new Error('No text content found in PDF');
    }

    console.log('PDF extraction successful, text length:', fullText.length);
    console.log('First 200 chars:', fullText.substring(0, 200));
    
    return fullText;
  } catch (error) {
    console.error('PDF Extraction Error:', error);
    if (error instanceof Error) {
      console.error('Error details:', error.name, error.message, error.stack);
      throw new Error(`Failed to extract text from PDF: ${error.message}`);
    } else {
      console.error('Non-Error exception:', error);
      throw new Error('Failed to extract text from PDF due to unexpected error.');
    }
  }
}

// Helper function to normalize text for consistent parsing
function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/\s+/g, ' ') // Collapse whitespace
    .replace(/rs\.?|inr|₹/gi, 'rs') // Normalize currency symbols
    .trim();
}

// Helper function to parse numbers from matched strings
function parseNumber(numStr: string): number {
  if (!numStr) return 0;
  // Remove commas and parse as integer
  const cleanNum = numStr.replace(/,/g, '');
  return parseInt(cleanNum) || 0;
}

export function parseFinancialData(text: string): ExtractedData {
  // Normalize text for consistent parsing
  const normalizedText = normalizeText(text);
  
  console.log('=== PARSING DEBUG ===');
  console.log('Original text length:', text.length);
  console.log('First 300 chars of normalized text:', normalizedText.substring(0, 300));
  
  // Robust patterns designed for your specific Form 16 format
  const patterns = {
    grossSalary: /\bgross\s*salary\s*:\s*rs\s*([0-9][0-9,]*)(?:\.\d{2})?/i,
    basicSalary: /\bsalary\s*under\s*section\s*17\s*\(\s*1\s*\)\s*:\s*rs\s*([0-9][0-9,]*)(?:\.\d{2})?/i,
    tdsDeducted: /(tax\s*deducted\s*at\s*source|\btds\b)[^:]*:\s*rs\s*([0-9][0-9,]*)(?:\.\d{2})?/i,
    section80C: /section\s*80c[^:]*:\s*rs\s*([0-9][0-9,]*)(?:\.\d{2})?/i,
    standardDeduction: /standard\s*deduction\s*:\s*rs\s*([0-9][0-9,]*)(?:\.\d{2})?/i,
    allowances: /allowances\s*exempt[^:]*\(\s*hra\s*\)\s*:\s*rs\s*([0-9][0-9,]*)(?:\.\d{2})?/i,
  };

  // Extract values with detailed debugging
  const results: any = {};
  
  results.grossSalary = parseNumber(normalizedText.match(patterns.grossSalary)?.[1] || '');
  console.log('Gross Salary match:', normalizedText.match(patterns.grossSalary), '→', results.grossSalary);
  
  results.basicSalary = parseNumber(normalizedText.match(patterns.basicSalary)?.[1] || '');
  console.log('Basic Salary match:', normalizedText.match(patterns.basicSalary), '→', results.basicSalary);
  
  // TDS uses group 2 because of the alternation group
  const tdsMatch = normalizedText.match(patterns.tdsDeducted);
  results.tdsDeducted = parseNumber(tdsMatch?.[2] || '');
  console.log('TDS match:', tdsMatch, '→', results.tdsDeducted);
  
  results.section80CDeductions = parseNumber(normalizedText.match(patterns.section80C)?.[1] || '');
  console.log('Section 80C match:', normalizedText.match(patterns.section80C), '→', results.section80CDeductions);
  
  const standardMatch = normalizedText.match(patterns.standardDeduction);
  results.standardDeduction = parseNumber(standardMatch?.[1] || '') || 50000; // Default to 50000 if not found
  console.log('Standard Deduction match:', standardMatch, '→', results.standardDeduction);
  
  results.allowances = parseNumber(normalizedText.match(patterns.allowances)?.[1] || '');
  console.log('Allowances match:', normalizedText.match(patterns.allowances), '→', results.allowances);
  
  results.otherIncome = 0; // Default
  
  console.log('Final parsed results:', results);
  console.log('=== END PARSING DEBUG ===');

  return {
    grossSalary: results.grossSalary,
    basicSalary: results.basicSalary,
    tdsDeducted: results.tdsDeducted,
    section80CDeductions: results.section80CDeductions,
    standardDeduction: results.standardDeduction,
    allowances: results.allowances,
    otherIncome: results.otherIncome,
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
