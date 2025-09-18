import type { ExtractedData, LLMProvider } from "@shared/schema";
import { createLLMService, type LLMService, type LLMExtractionResult } from "./llm-services";

// Import regex extraction logic from frontend (we'll port it to server)
// For now, we'll reimplement the regex logic here for server-side use

export interface EnhancedExtractionResult {
  success: boolean;
  data: ExtractedData;
  extractionMethod: 'llm' | 'regex' | 'manual';
  confidence: number;
  documentType?: 'form16a' | 'form16b' | 'invalid';
  validationIssues: string[];
  llmProvider?: string;
  error?: string;
}

export interface ExtractionConfig {
  provider?: LLMProvider;
  apiKey?: string;
  skipLLM?: boolean;
  enableFallback?: boolean;
}

// Enhanced Data Extraction Service that orchestrates LLM + regex fallback
export class EnhancedDataExtractionService {
  private llmService?: LLMService;

  constructor(config?: ExtractionConfig) {
    if (config?.provider && config?.apiKey && !config?.skipLLM) {
      try {
        this.llmService = createLLMService(config.provider, config.apiKey);
      } catch (error) {
        console.error('Failed to initialize LLM service:', error);
      }
    }
  }

  /**
   * Main extraction method with smart fallback strategy
   */
  async extractData(documentText: string, config?: ExtractionConfig): Promise<EnhancedExtractionResult> {
    const validationIssues: string[] = [];
    
    try {
      // Phase 1: Document type detection and basic validation
      const documentType = this.detectDocumentType(documentText);
      
      if (documentType === 'invalid') {
        return {
          success: false,
          data: this.getEmptyExtractedData(),
          extractionMethod: 'manual',
          confidence: 0,
          documentType,
          validationIssues: ['Document does not appear to be a valid Form 16'],
          error: 'Invalid document type detected'
        };
      }

      // Phase 2: Try LLM extraction first (if configured)
      if (this.llmService && !config?.skipLLM) {
        try {
          const llmResult = await this.llmService.extractForm16Data(documentText);
          
          if (llmResult.success && llmResult.data && llmResult.confidence! > 0.3) {
            // Validate and enhance LLM results
            const validatedData = this.validateAndCorrectData(llmResult.data);
            const dataValidationIssues = this.validateDataConsistency(validatedData);
            
            return {
              success: true,
              data: validatedData,
              extractionMethod: 'llm',
              confidence: llmResult.confidence!,
              documentType: llmResult.documentType || documentType,
              validationIssues: [...(llmResult.validationIssues || []), ...dataValidationIssues],
              llmProvider: this.llmService.getProviderName()
            };
          } else {
            validationIssues.push('LLM extraction confidence too low, falling back to regex');
          }
        } catch (error) {
          console.error('LLM extraction failed:', error);
          validationIssues.push(`LLM extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }

      // Phase 3: Fallback to regex extraction
      const regexData = this.regexExtraction(documentText);
      const validatedData = this.validateAndCorrectData(regexData);
      const dataValidationIssues = this.validateDataConsistency(validatedData);
      
      // Calculate confidence based on how much data was extracted
      const confidence = this.calculateRegexConfidence(validatedData);
      
      return {
        success: confidence > 0,
        data: validatedData,
        extractionMethod: 'regex',
        confidence,
        documentType,
        validationIssues: [...validationIssues, ...dataValidationIssues],
        error: confidence === 0 ? 'No financial data could be extracted from the document' : undefined
      };

    } catch (error) {
      console.error('Enhanced extraction failed:', error);
      return {
        success: false,
        data: this.getEmptyExtractedData(),
        extractionMethod: 'manual',
        confidence: 0,
        validationIssues: [`Extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`],
        error: 'Failed to process document'
      };
    }
  }

  /**
   * Smart document type detection (Form 16A vs 16B vs invalid)
   */
  private detectDocumentType(text: string): 'form16a' | 'form16b' | 'invalid' {
    const normalizedText = text.toLowerCase();
    
    // Check for Form 16A indicators
    const form16aIndicators = [
      'form 16a',
      'form16a',
      'tds certificate',
      'tax deducted at source certificate',
      'certificate under section 203'
    ];
    
    // Check for Form 16B indicators  
    const form16bIndicators = [
      'form 16b',
      'form16b',
      'tds certificate for tax deducted on salary',
      'certificate for tax deducted from salary',
      'income from salary'
    ];
    
    // Check for general Form 16 indicators
    const generalIndicators = [
      'form 16',
      'form16',
      'tds',
      'tax deducted',
      'gross salary',
      'basic salary',
      'section 80c',
      'standard deduction',
      'pan',
      'assessment year'
    ];

    // Specific checks
    if (form16aIndicators.some(indicator => normalizedText.includes(indicator))) {
      return 'form16a';
    }
    
    if (form16bIndicators.some(indicator => normalizedText.includes(indicator))) {
      return 'form16b';
    }
    
    // Check if it has enough general Form 16 content
    const matchCount = generalIndicators.filter(indicator => normalizedText.includes(indicator)).length;
    
    if (matchCount >= 4) {
      // Default to Form 16B if we can't determine specifically
      return 'form16b';
    }
    
    return 'invalid';
  }

  /**
   * Regex-based extraction (ported from client-side logic)
   */
  private regexExtraction(text: string): ExtractedData {
    // Normalize text for consistent parsing
    const normalizedText = text
      .toLowerCase()
      .replace(/\s+/g, ' ') // Collapse whitespace
      .replace(/rs\.?|inr|₹/gi, 'rs') // Normalize currency symbols
      .trim();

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
      ]
    };

    // Helper function to extract value using multiple patterns
    const extractWithPatterns = (patternArray: RegExp[]): number => {
      for (const pattern of patternArray) {
        const match = normalizedText.match(pattern);
        if (match) {
          const value = this.parseNumber(match[1] || match[2] || '');
          if (value > 0) {
            return value;
          }
        }
      }
      return 0;
    };

    // Extract values with enhanced pattern matching
    const results = {
      grossSalary: extractWithPatterns(patterns.grossSalary),
      basicSalary: extractWithPatterns(patterns.basicSalary),
      tdsDeducted: extractWithPatterns(patterns.tdsDeducted),
      section80CDeductions: extractWithPatterns(patterns.section80C),
      standardDeduction: extractWithPatterns(patterns.standardDeduction) || 50000, // Default to 50000
      allowances: extractWithPatterns(patterns.allowances),
      otherIncome: 0 // Default
    };

    return results;
  }

  /**
   * Parse number from string, removing commas
   */
  private parseNumber(numStr: string): number {
    if (!numStr) return 0;
    const cleanNum = numStr.replace(/,/g, '');
    return parseInt(cleanNum) || 0;
  }

  /**
   * Validate and correct extracted data with smart defaults
   */
  private validateAndCorrectData(data: ExtractedData): ExtractedData {
    const corrected = { ...data };

    // If basic salary is 0 but gross salary exists, estimate basic as 40% of gross
    if (corrected.basicSalary === 0 && corrected.grossSalary > 0) {
      corrected.basicSalary = Math.round(corrected.grossSalary * 0.4);
    }

    // Ensure section 80C doesn't exceed legal limit
    if (corrected.section80CDeductions > 150000) {
      corrected.section80CDeductions = 150000;
    }

    // Ensure standard deduction has a reasonable default
    if (corrected.standardDeduction === 0) {
      corrected.standardDeduction = 50000;
    }

    // Ensure all values are non-negative
    Object.keys(corrected).forEach(key => {
      const numKey = key as keyof ExtractedData;
      if (corrected[numKey] < 0) {
        corrected[numKey] = 0;
      }
    });

    return corrected;
  }

  /**
   * Validate data consistency and identify potential issues
   */
  private validateDataConsistency(data: ExtractedData): string[] {
    const issues: string[] = [];

    // Check if TDS is reasonable compared to gross salary
    if (data.tdsDeducted > data.grossSalary) {
      issues.push('TDS amount appears to be higher than gross salary');
    }

    // Check if basic salary is reasonable compared to gross salary
    if (data.basicSalary > data.grossSalary) {
      issues.push('Basic salary appears to be higher than gross salary');
    }

    // Check if gross salary is suspiciously low
    if (data.grossSalary > 0 && data.grossSalary < 100000) {
      issues.push('Gross salary appears to be unusually low');
    }

    // Check if section 80C exceeds limit
    if (data.section80CDeductions > 150000) {
      issues.push('Section 80C deductions exceed the legal limit of ₹1,50,000');
    }

    // Check if no meaningful data was extracted
    if (data.grossSalary === 0 && data.tdsDeducted === 0) {
      issues.push('No significant financial data could be extracted');
    }

    return issues;
  }

  /**
   * Calculate confidence score for regex extraction
   */
  private calculateRegexConfidence(data: ExtractedData): number {
    let score = 0;
    let maxScore = 7; // Total fields we're checking

    // Core fields scoring
    if (data.grossSalary > 0) score += 2; // Most important
    if (data.basicSalary > 0) score += 1;
    if (data.tdsDeducted > 0) score += 2; // Very important
    if (data.section80CDeductions > 0) score += 1;
    if (data.standardDeduction > 0) score += 0.5; // Usually defaults to 50000
    if (data.allowances > 0) score += 0.5;

    return Math.min(score / maxScore, 1.0);
  }

  /**
   * Get empty extracted data structure
   */
  private getEmptyExtractedData(): ExtractedData {
    return {
      grossSalary: 0,
      basicSalary: 0,
      tdsDeducted: 0,
      section80CDeductions: 0,
      standardDeduction: 50000, // Default value
      allowances: 0,
      otherIncome: 0
    };
  }
}

// Factory function for easier usage
export function createEnhancedExtractionService(config?: ExtractionConfig): EnhancedDataExtractionService {
  return new EnhancedDataExtractionService(config);
}