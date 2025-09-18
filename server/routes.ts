import type { Express } from "express";
import { createServer, type Server } from "http";
import { z } from "zod";
import { storage } from "./storage";
import { createEnhancedExtractionService, type ExtractionConfig, type EnhancedExtractionResult } from "./enhanced-extraction";
import { createLLMServiceFromSecrets, type LLMProvider } from "./llm-services";
import type { LLMConfiguration } from "@shared/schema";

// Request validation schemas
const extractWithLLMSchema = z.object({
  documentText: z.string().min(1, "Document text is required"),
  config: z.object({
    provider: z.enum(['openai', 'gemini', 'xai']).optional(),
    skipLLM: z.boolean().default(false),
    enableFallback: z.boolean().default(true)
  }).optional()
});

const testConnectionSchema = z.object({
  provider: z.enum(['openai', 'gemini', 'xai'])
});

type ExtractWithLLMRequest = z.infer<typeof extractWithLLMSchema>;
type TestConnectionRequest = z.infer<typeof testConnectionSchema>;

export async function registerRoutes(app: Express): Promise<Server> {
  // Middleware for JSON parsing (if not already configured)
  app.use('/api', (req, res, next) => {
    if (!req.body && req.headers['content-type']?.includes('application/json')) {
      // Express should handle this automatically, but just in case
    }
    next();
  });

  /**
   * Enhanced data extraction endpoint with LLM integration
   * POST /api/extract-with-llm
   */
  app.post('/api/extract-with-llm', async (req, res) => {
    try {
      // Validate request body
      const validation = extractWithLLMSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({
          success: false,
          error: 'Invalid request data',
          details: validation.error.errors
        });
      }

      const { documentText, config } = validation.data;

      // API keys are now managed server-side through environment variables
      // No client-side validation needed

      // Create extraction service with configuration
      const extractionService = createEnhancedExtractionService(config);

      // Perform extraction
      const result: EnhancedExtractionResult = await extractionService.extractData(documentText, config);

      // Return results
      return res.json({
        success: result.success,
        data: result.data,
        extractionMethod: result.extractionMethod,
        confidence: result.confidence,
        documentType: result.documentType,
        validationIssues: result.validationIssues,
        llmProvider: result.llmProvider,
        error: result.error
      });

    } catch (error) {
      console.error('Extract with LLM API error:', error);
      
      // Don't expose sensitive error details in production
      const isDev = process.env.NODE_ENV === 'development';
      
      return res.status(500).json({
        success: false,
        error: 'Internal server error during extraction',
        details: isDev ? (error instanceof Error ? error.message : 'Unknown error') : undefined
      });
    }
  });

  /**
   * Test LLM provider connection
   * POST /api/test-llm-connection
   */
  app.post('/api/test-llm-connection', async (req, res) => {
    try {
      // Validate request body
      const validation = testConnectionSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({
          success: false,
          error: 'Invalid request data',
          details: validation.error.errors
        });
      }

      const { provider } = validation.data;

      try {
        // Test connection using server-side secrets
        const llmService = createLLMServiceFromSecrets(provider);
        const connectionValid = await llmService.validateConnection();
        
        if (!connectionValid) {
          return res.json({
            success: false,
            provider,
            error: 'Connection validation failed',
            message: `Failed to connect to ${provider}. Please check your API key configuration.`,
            connectionValid: false
          });
        }
        
        // Connection is valid
        return res.json({
          success: true,
          provider,
          message: `Successfully connected to ${provider}`,
          connectionValid: true
        });
      } catch (serviceError) {
        // Handle missing API key or service creation errors
        return res.json({
          success: false,
          provider,
          error: 'Service configuration error',
          message: serviceError instanceof Error ? serviceError.message : 'Failed to initialize service',
          connectionValid: false
        });
      }

    } catch (error) {
      console.error('Test LLM connection error:', error);
      
      return res.status(200).json({
        success: false,
        error: 'Connection test failed',
        message: error instanceof Error ? error.message : 'Unknown connection error',
        connectionValid: false
      });
    }
  });

  /**
   * Health check endpoint
   * GET /api/health
   */
  app.get('/api/health', (req, res) => {
    res.json({
      success: true,
      message: 'Tax calculation service is running',
      timestamp: new Date().toISOString()
    });
  });

  const httpServer = createServer(app);

  return httpServer;
}
