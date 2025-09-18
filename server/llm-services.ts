import OpenAI from "openai";
import { GoogleGenerativeAI } from "@google/generative-ai";
import Groq from "groq-sdk";
import type { ExtractedData, LLMProvider } from "@shared/schema";

// LLM Service interface with extractForm16Data method
export interface LLMService {
  extractForm16Data(documentText: string): Promise<LLMExtractionResult>;
  validateConnection(): Promise<boolean>;
  getProviderName(): string;
}

export interface LLMExtractionResult {
  success: boolean;
  data?: ExtractedData;
  confidence?: number;
  documentType?: 'form16a' | 'form16b' | 'invalid';
  validationIssues?: string[];
  error?: string;
}

// Common prompt template for Form 16 extraction
const FORM16_EXTRACTION_PROMPT = `
You are an expert in Indian tax documents. Analyze the provided Form 16 document text and extract financial data.

VALIDATION REQUIREMENTS:
1. Verify this is a genuine Form 16 (Form 16A or Form 16B) document
2. Check for required sections like TDS Certificate, employer details, employee details
3. Validate that numerical values are reasonable and consistent

EXTRACTION REQUIREMENTS:
Extract the following financial data in JSON format:
{
  "documentType": "form16a" | "form16b" | "invalid",
  "extractedData": {
    "grossSalary": number,
    "basicSalary": number,
    "tdsDeducted": number,
    "section80CDeductions": number,
    "standardDeduction": number,
    "allowances": number,
    "otherIncome": number
  },
  "confidence": number (0-1),
  "validationIssues": string[] (list any issues found),
  "employeeDetails": {
    "name": string,
    "pan": string,
    "designation": string
  } (optional, if clearly visible)
}

IMPORTANT NOTES:
- Return 0 for any field that cannot be found or extracted reliably
- Confidence should reflect the overall quality of extraction (1.0 = perfect, 0.0 = failed)
- If document is not a valid Form 16, set documentType to "invalid" and confidence to 0
- Standard deduction defaults to 50000 if not specified and document appears valid
- For basic salary, if not found, estimate as 40% of gross salary if gross salary is available
- Section 80C deductions should not exceed 150000 (legal limit)

Document text to analyze:
`;

// OpenAI GPT-5 Service Implementation
export class OpenAIService implements LLMService {
  private client: OpenAI;
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
    this.client = new OpenAI({ 
      apiKey: this.apiKey,
      timeout: 60000 // 60 second timeout
    });
  }

  async validateConnection(): Promise<boolean> {
    try {
      // Test with a simple completion to validate API key
      const response = await this.client.chat.completions.create({
        model: "gpt-4o", // Using widely available GPT-4 Turbo model
        messages: [{ role: "user", content: "Hello" }],
        max_tokens: 5
      });
      return response.choices.length > 0;
    } catch (error) {
      console.error('OpenAI connection validation failed:', error);
      return false;
    }
  }

  async extractForm16Data(documentText: string): Promise<LLMExtractionResult> {
    try {
      const response = await this.client.chat.completions.create({
        model: "gpt-4o", // Using widely available GPT-4 Turbo model
        messages: [
          {
            role: "system",
            content: "You are an expert in Indian tax documents and Form 16 analysis. Extract financial data accurately and validate document authenticity."
          },
          {
            role: "user",
            content: FORM16_EXTRACTION_PROMPT + documentText
          }
        ],
        response_format: { type: "json_object" },
        max_tokens: 1500
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      
      return {
        success: true,
        data: result.extractedData,
        confidence: result.confidence || 0,
        documentType: result.documentType || 'invalid',
        validationIssues: result.validationIssues || []
      };
    } catch (error) {
      console.error('OpenAI extraction failed:', error);
      return {
        success: false,
        error: `OpenAI extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  getProviderName(): string {
    return 'OpenAI GPT-4o';
  }
}

// Google Gemini Service Implementation
export class GeminiService implements LLMService {
  private client: GoogleGenerativeAI;
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
    this.client = new GoogleGenerativeAI(this.apiKey);
  }

  async validateConnection(): Promise<boolean> {
    try {
      // Test with a simple generation to validate API key
      const model = this.client.getGenerativeModel({ model: "gemini-1.5-flash" });
      const result = await model.generateContent("Hello");
      const response = await result.response;
      return !!response.text();
    } catch (error) {
      console.error('Gemini connection validation failed:', error);
      return false;
    }
  }

  async extractForm16Data(documentText: string): Promise<LLMExtractionResult> {
    try {
      const model = this.client.getGenerativeModel({ 
        model: "gemini-1.5-flash",
        systemInstruction: "You are an expert in Indian tax documents and Form 16 analysis. Extract financial data accurately and validate document authenticity."
      });
      
      const result = await model.generateContent([
        FORM16_EXTRACTION_PROMPT + documentText,
        "\nPlease respond with valid JSON only."
      ]);
      
      const response = await result.response;
      const text = response.text();
      
      // Clean up the response text to extract JSON
      let jsonText = text;
      if (text.includes('```json')) {
        jsonText = text.split('```json')[1].split('```')[0].trim();
      } else if (text.includes('```')) {
        jsonText = text.split('```')[1].trim();
      }
      
      const parsedResult = JSON.parse(jsonText);
      
      return {
        success: true,
        data: parsedResult.extractedData,
        confidence: parsedResult.confidence || 0,
        documentType: parsedResult.documentType || 'invalid',
        validationIssues: parsedResult.validationIssues || []
      };
    } catch (error) {
      console.error('Gemini extraction failed:', error);
      return {
        success: false,
        error: `Gemini extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  getProviderName(): string {
    return 'Google Gemini 1.5-Flash';
  }
}

// xAI Grok Service Implementation
export class XAIService implements LLMService {
  private client: OpenAI;
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
    this.client = new OpenAI({ 
      baseURL: "https://api.x.ai/v1", 
      apiKey: this.apiKey,
      timeout: 60000 // 60 second timeout
    });
  }

  async validateConnection(): Promise<boolean> {
    try {
      // Test with a simple completion to validate API key
      const response = await this.client.chat.completions.create({
        model: "grok-2-1212",
        messages: [{ role: "user", content: "Hello" }],
        max_tokens: 5
      });
      return response.choices.length > 0;
    } catch (error) {
      console.error('xAI connection validation failed:', error);
      return false;
    }
  }

  async extractForm16Data(documentText: string): Promise<LLMExtractionResult> {
    try {
      const response = await this.client.chat.completions.create({
        model: "grok-2-1212",
        messages: [
          {
            role: "system",
            content: "You are an expert in Indian tax documents and Form 16 analysis. Extract financial data accurately and validate document authenticity."
          },
          {
            role: "user",
            content: FORM16_EXTRACTION_PROMPT + documentText
          }
        ],
        response_format: { type: "json_object" },
        max_tokens: 1500
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      
      return {
        success: true,
        data: result.extractedData,
        confidence: result.confidence || 0,
        documentType: result.documentType || 'invalid',
        validationIssues: result.validationIssues || []
      };
    } catch (error) {
      console.error('xAI extraction failed:', error);
      return {
        success: false,
        error: `xAI extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  getProviderName(): string {
    return 'xAI Grok 2';
  }
}

// Groq Service Implementation using groq-sdk
export class GroqService implements LLMService {
  private client: Groq;
  private apiKey: string;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.GROQ_API_KEY || '';
    if (!this.apiKey) {
      throw new Error('Groq API key not provided. Set GROQ_API_KEY environment variable.');
    }
    
    this.client = new Groq({ 
      apiKey: this.apiKey,
    });
  }

  async validateConnection(): Promise<boolean> {
    try {
      const response = await this.client.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        messages: [{ role: "user", content: "Hello" }],
        max_tokens: 5,
      });
      return response.choices.length > 0;
    } catch (error) {
      console.error('Groq connection validation failed:', error);
      return false;
    }
  }

  getProviderName(): string {
    return 'Groq Llama 3.3 70B';
  }

  async extractForm16Data(documentText: string): Promise<LLMExtractionResult> {
    try {
      const prompt = FORM16_EXTRACTION_PROMPT + documentText;

      const response = await this.client.chat.completions.create({
        model: "llama-3.3-70b-versatile", // Using the latest Llama model
        messages: [
          {
            role: "system",
            content: "You are an expert in Indian tax documents and Form 16 analysis. Always respond with valid JSON only."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        max_tokens: 4000,
        temperature: 0.1, // Low temperature for consistent extraction
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error('Empty response from Groq');
      }

      const result = JSON.parse(content);

      return {
        success: true,
        data: result.extractedData || {},
        confidence: result.confidence || 0,
        documentType: result.documentType || 'invalid',
        validationIssues: result.validationIssues || []
      };

    } catch (error) {
      console.error('Groq Form 16 extraction error:', error);
      return {
        success: false,
        error: `Groq extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        confidence: 0,
        documentType: 'invalid'
      };
    }
  }
}

// Factory function to create LLM service instances using server-side API keys
export function createLLMService(provider: LLMProvider, apiKey?: string): LLMService {
  let providerApiKey = apiKey;
  
  // If no API key provided, try to get from environment variables
  if (!providerApiKey) {
    switch (provider) {
      case 'openai':
        providerApiKey = process.env.OPENAI_API_KEY;
        break;
      case 'gemini':
        providerApiKey = process.env.GEMINI_API_KEY;
        break;
      case 'xai':
        providerApiKey = process.env.XAI_API_KEY;
        break;
      case 'groq':
        providerApiKey = process.env.GROQ_API_KEY;
        break;
    }
  }
  
  if (!providerApiKey) {
    throw new Error(`API key not found for ${provider}. Please set the appropriate environment variable.`);
  }

  switch (provider) {
    case 'openai':
      return new OpenAIService(providerApiKey);
    case 'gemini':
      return new GeminiService(providerApiKey);
    case 'xai':
      return new XAIService(providerApiKey);
    case 'groq':
      return new GroqService(providerApiKey);
    default:
      throw new Error(`Unsupported LLM provider: ${provider}`);
  }
}

// Factory function using only server-side secrets
export function createLLMServiceFromSecrets(provider: LLMProvider): LLMService {
  return createLLMService(provider);
}

// Utility function to validate API key format
export function validateApiKeyFormat(provider: LLMProvider, apiKey: string): boolean {
  if (!apiKey || typeof apiKey !== 'string') {
    return false;
  }

  switch (provider) {
    case 'openai':
      return apiKey.startsWith('sk-') && apiKey.length > 20;
    case 'gemini':
      return apiKey.length > 20; // Basic length validation for Gemini
    case 'xai':
      return apiKey.startsWith('xai-') && apiKey.length > 20;
    case 'groq':
      return apiKey.startsWith('gsk_') && apiKey.length > 30; // Groq API keys start with gsk_
    default:
      return false;
  }
}