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
  
  // Debug logging (only in development)
  const isDev = import.meta.env.DEV;
  if (isDev) {
    console.log('=== PARSING DEBUG ===');
    console.log('Original text length:', text.length);
    // Redact sensitive content in logs
    console.log('Normalized text preview:', normalizedText.substring(0, 100) + '...[REDACTED]');
  }
  
  // Enhanced robust patterns for various Form 16 formats
  const patterns = {
    // Enhanced gross salary patterns with multiple variations
    grossSalary: [
      /\bgross\s*salary\s*:\s*(?:rs\.?)?\s*([0-9][0-9,]*)(?:\.\d{2})?/i,
      /\btotal\s*income\s*from\s*salary\s*:\s*(?:rs\.?)?\s*([0-9][0-9,]*)(?:\.\d{2})?/i,
      /\bincome\s*under\s*head\s*salary\s*:\s*(?:rs\.?)?\s*([0-9][0-9,]*)(?:\.\d{2})?/i,
      /\bgross\s*total\s*income\s*:\s*(?:rs\.?)?\s*([0-9][0-9,]*)(?:\.\d{2})?/i
    ],
    // Enhanced basic salary patterns
    basicSalary: [
      /\bsalary\s*under\s*section\s*17\s*\(\s*1\s*\)\s*:\s*(?:rs\.?)?\s*([0-9][0-9,]*)(?:\.\d{2})?/i,
      /\bbasic\s*salary\s*:\s*(?:rs\.?)?\s*([0-9][0-9,]*)(?:\.\d{2})?/i,
      /\bbasic\s*pay\s*:\s*(?:rs\.?)?\s*([0-9][0-9,]*)(?:\.\d{2})?/i,
      /\b17\s*\(\s*1\s*\)\s*salary\s*:\s*(?:rs\.?)?\s*([0-9][0-9,]*)(?:\.\d{2})?/i
    ],
    // Enhanced TDS patterns
    tdsDeducted: [
      /(tax\s*deducted\s*at\s*source|\btds\b)[^:]*:\s*(?:rs\.?)?\s*([0-9][0-9,]*)(?:\.\d{2})?/i,
      /\btax\s*deducted\s*:\s*(?:rs\.?)?\s*([0-9][0-9,]*)(?:\.\d{2})?/i,
      /\btds\s*deducted\s*:\s*(?:rs\.?)?\s*([0-9][0-9,]*)(?:\.\d{2})?/i,
      /\b192[a-z]*\s*tds\s*:\s*(?:rs\.?)?\s*([0-9][0-9,]*)(?:\.\d{2})?/i
    ],
    // Enhanced 80C patterns
    section80C: [
      /section\s*80c[^:]*:\s*(?:rs\.?)?\s*([0-9][0-9,]*)(?:\.\d{2})?/i,
      /\b80c\s*deduction[^:]*:\s*(?:rs\.?)?\s*([0-9][0-9,]*)(?:\.\d{2})?/i,
      /\bdeduction\s*under\s*chapter\s*vi[^:]*80c[^:]*:\s*(?:rs\.?)?\s*([0-9][0-9,]*)(?:\.\d{2})?/i,
      /\b80c\s*investments?[^:]*:\s*(?:rs\.?)?\s*([0-9][0-9,]*)(?:\.\d{2})?/i
    ],
    // Enhanced standard deduction patterns
    standardDeduction: [
      /standard\s*deduction\s*:\s*(?:rs\.?)?\s*([0-9][0-9,]*)(?:\.\d{2})?/i,
      /\bdeduction\s*u\/s\s*16\s*\(ia\)\s*:\s*(?:rs\.?)?\s*([0-9][0-9,]*)(?:\.\d{2})?/i,
      /\bstandard\s*deduction\s*under\s*section\s*16\s*:\s*(?:rs\.?)?\s*([0-9][0-9,]*)(?:\.\d{2})?/i
    ],
    // Enhanced allowances patterns
    allowances: [
      /allowances\s*exempt[^:]*\(\s*hra\s*\)\s*:\s*(?:rs\.?)?\s*([0-9][0-9,]*)(?:\.\d{2})?/i,
      /\bhra\s*exemption[^:]*:\s*(?:rs\.?)?\s*([0-9][0-9,]*)(?:\.\d{2})?/i,
      /\bexempt\s*allowances[^:]*:\s*(?:rs\.?)?\s*([0-9][0-9,]*)(?:\.\d{2})?/i,
      /\ballowances\s*not\s*taxable[^:]*:\s*(?:rs\.?)?\s*([0-9][0-9,]*)(?:\.\d{2})?/i
    ],
    // Additional useful patterns
    employerNps: [
      /\bemployer\s*nps\s*contribution[^:]*:\s*(?:rs\.?)?\s*([0-9][0-9,]*)(?:\.\d{2})?/i,
      /\bnps\s*employer[^:]*:\s*(?:rs\.?)?\s*([0-9][0-9,]*)(?:\.\d{2})?/i
    ]
  };

  // Helper function to extract value using multiple patterns
  const extractWithPatterns = (patternArray: RegExp[], fieldName: string): number => {
    for (const pattern of patternArray) {
      const match = normalizedText.match(pattern);
      if (match) {
        const value = parseNumber(match[1] || match[2] || '');
        if (value > 0) {
          if (isDev) {
            console.log(`${fieldName} match found:`, value);
          }
          return value;
        }
      }
    }
    if (isDev) {
      console.log(`${fieldName}: No match found`);
    }
    return 0;
  };

  // Extract values with enhanced pattern matching
  const results: any = {};
  
  results.grossSalary = extractWithPatterns(patterns.grossSalary, 'Gross Salary');
  results.basicSalary = extractWithPatterns(patterns.basicSalary, 'Basic Salary');
  results.tdsDeducted = extractWithPatterns(patterns.tdsDeducted, 'TDS Deducted');
  results.section80CDeductions = extractWithPatterns(patterns.section80C, 'Section 80C');
  
  // Standard deduction with fallback to 50000
  const standardDeduction = extractWithPatterns(patterns.standardDeduction, 'Standard Deduction');
  results.standardDeduction = standardDeduction || 50000;
  
  results.allowances = extractWithPatterns(patterns.allowances, 'Allowances');
  
  // Try to extract employer NPS if available
  const employerNps = extractWithPatterns(patterns.employerNps, 'Employer NPS');
  
  results.otherIncome = 0; // Default
  
  console.log('Final parsed results:', results);
  console.log('=== END PARSING DEBUG ===');

  // Additional validation and smart defaults
  if (results.basicSalary === 0 && results.grossSalary > 0) {
    // Estimate basic salary as 40% of gross salary if not found
    results.basicSalary = Math.round(results.grossSalary * 0.4);
    if (isDev) {
      console.log(`Basic Salary estimated from gross: ${results.basicSalary}`);
    }
  }

  // Validate that numbers make sense
  if (results.tdsDeducted > results.grossSalary) {
    if (isDev) {
      console.warn('TDS amount seems too high compared to gross salary');
    }
  }

  if (results.section80CDeductions > 150000) {
    if (isDev) {
      console.warn('Section 80C deductions exceed the maximum limit of ₹1,50,000');
    }
    results.section80CDeductions = 150000;
  }

  const finalResults = {
    grossSalary: results.grossSalary,
    basicSalary: results.basicSalary,
    tdsDeducted: results.tdsDeducted,
    section80CDeductions: results.section80CDeductions,
    standardDeduction: results.standardDeduction,
    allowances: results.allowances,
    otherIncome: results.otherIncome,
  };

  if (isDev) {
    console.log('=== FINAL EXTRACTION RESULTS ===');
    console.log('Gross Salary:', finalResults.grossSalary);
    console.log('Basic Salary:', finalResults.basicSalary);
    console.log('TDS Deducted:', finalResults.tdsDeducted);
    console.log('Section 80C:', finalResults.section80CDeductions);
    console.log('Standard Deduction:', finalResults.standardDeduction);
    console.log('Allowances:', finalResults.allowances);
    console.log('=== END EXTRACTION RESULTS ===');
  }

  return finalResults;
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

// Enhanced processFile function with LLM integration
export async function processFileWithLLM(
  file: File, 
  llmConfig?: { 
    provider?: 'openai' | 'gemini' | 'xai'; 
    apiKey?: string; 
    skipLLM?: boolean; 
  }
): Promise<{ 
  text: string; 
  data: ExtractedData; 
  metadata: {
    method: 'llm' | 'regex' | 'manual';
    confidence: number;
    documentType?: 'form16a' | 'form16b' | 'invalid';
    validationIssues?: string[];
    llmProvider?: string;
  };
}> {
  // First extract text from the file
  let text: string;

  if (file.type === 'application/pdf') {
    text = await extractTextFromPDF(file);
  } else if (file.type.startsWith('image/')) {
    text = await extractTextFromImage(file);
  } else {
    throw new Error('Unsupported file type. Please upload a PDF or image file.');
  }

  // If LLM is configured and not skipped, try LLM extraction first
  if (llmConfig?.provider && llmConfig?.apiKey && !llmConfig?.skipLLM) {
    try {
      const response = await fetch('/api/extract-with-llm', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          documentText: text,
          config: {
            provider: llmConfig.provider,
            apiKey: llmConfig.apiKey,
            skipLLM: false,
            enableFallback: true
          }
        })
      });

      if (response.ok) {
        const result = await response.json();
        
        if (result.success && result.data) {
          return {
            text,
            data: result.data,
            metadata: {
              method: result.extractionMethod,
              confidence: result.confidence,
              documentType: result.documentType,
              validationIssues: result.validationIssues || [],
              llmProvider: result.llmProvider
            }
          };
        } else {
          console.warn('LLM extraction failed, falling back to regex:', result.error);
        }
      } else {
        console.warn('LLM API request failed, falling back to regex');
      }
    } catch (error) {
      console.warn('LLM extraction error, falling back to regex:', error);
    }
  }

  // Fallback to traditional regex extraction
  const data = parseFinancialData(text);
  
  // Calculate confidence for regex extraction
  const confidence = calculateRegexConfidence(data);
  
  return {
    text,
    data,
    metadata: {
      method: 'regex',
      confidence,
      validationIssues: validateDataConsistency(data)
    }
  };
}

// Helper function to calculate confidence for regex extraction
function calculateRegexConfidence(data: ExtractedData): number {
  let score = 0;
  let maxScore = 7;

  if (data.grossSalary > 0) score += 2;
  if (data.basicSalary > 0) score += 1;
  if (data.tdsDeducted > 0) score += 2;
  if (data.section80CDeductions > 0) score += 1;
  if (data.standardDeduction > 0) score += 0.5;
  if (data.allowances > 0) score += 0.5;

  return Math.min(score / maxScore, 1.0);
}

// Helper function to validate data consistency
function validateDataConsistency(data: ExtractedData): string[] {
  const issues: string[] = [];

  if (data.tdsDeducted > data.grossSalary) {
    issues.push('TDS amount appears to be higher than gross salary');
  }

  if (data.basicSalary > data.grossSalary) {
    issues.push('Basic salary appears to be higher than gross salary');
  }

  if (data.grossSalary > 0 && data.grossSalary < 100000) {
    issues.push('Gross salary appears to be unusually low');
  }

  if (data.section80CDeductions > 150000) {
    issues.push('Section 80C deductions exceed the legal limit of ₹1,50,000');
  }

  if (data.grossSalary === 0 && data.tdsDeducted === 0) {
    issues.push('No significant financial data could be extracted');
  }

  return issues;
}
