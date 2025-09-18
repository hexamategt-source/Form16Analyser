import { useState, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Upload, FileText, Image } from 'lucide-react';
import { processFile, processFileWithLLM } from '@/lib/dataExtraction';
import type { ExtractedData, LLMConfiguration } from '@shared/schema';

interface FileUploadProps {
  onDataExtracted: (text: string, data: ExtractedData, metadata?: {
    method: 'llm' | 'regex' | 'manual';
    confidence: number;
    documentType?: 'form16a' | 'form16b' | 'invalid';
    validationIssues?: string[];
    llmProvider?: string;
  }) => void;
  onError: (error: string) => void;
  llmConfiguration?: LLMConfiguration;
}

export function FileUpload({ onDataExtracted, onError, llmConfiguration }: FileUploadProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (file: File) => {
    if (!file) return;

    // Validate file type
    const validTypes = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg'];
    if (!validTypes.includes(file.type)) {
      onError('Please upload a PDF or image file (PNG, JPG, JPEG)');
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      onError('File size should be less than 10MB');
      return;
    }

    setIsProcessing(true);
    setProgress(10);

    try {
      setProgress(30);
      
      // Use LLM extraction if configured, otherwise fallback to traditional extraction
      if (llmConfiguration?.isConfigured && !llmConfiguration?.skipLLM && llmConfiguration?.provider && llmConfiguration?.apiKey) {
        const { text, data, metadata } = await processFileWithLLM(file, {
          provider: llmConfiguration.provider,
          apiKey: llmConfiguration.apiKey,
          skipLLM: false
        });
        setProgress(80);
        
        setTimeout(() => {
          setProgress(100);
          onDataExtracted(text, data, metadata);
          setIsProcessing(false);
          setProgress(0);
        }, 500);
      } else {
        // Traditional extraction
        const { text, data } = await processFile(file);
        setProgress(80);
        
        setTimeout(() => {
          setProgress(100);
          onDataExtracted(text, data);
          setIsProcessing(false);
          setProgress(0);
        }, 500);
      }
    } catch (error) {
      setIsProcessing(false);
      setProgress(0);
      onError(error instanceof Error ? error.message : 'Failed to process file');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelect(e.target.files[0]);
    }
  };

  return (
    <div className="card-professional mobile-slide-in mobile-performance-optimized">
      <div className="card-spacing-mobile">
        <div className="flex items-center space-x-3 mb-4 sm:mb-6">
          <div className="bg-primary/10 text-primary p-2 rounded-lg touch-target">
            <Upload className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <h2 className="heading-section">Step 1: Upload Form 16</h2>
        </div>
        
        <div
          className={`border-2 border-dashed rounded-lg sm:rounded-xl p-6 sm:p-8 md:p-12 text-center cursor-pointer touch-target-large transition-all duration-300 ease-out mobile-performance-optimized ${
            dragOver
              ? 'border-primary bg-primary/10 shadow-md scale-[1.02] sm:scale-105 sm:shadow-lg mobile-touch-feedback'
              : 'border-border hover:border-primary hover:bg-primary/5 active:bg-primary/5 active:scale-[0.98] sm:hover:shadow-md sm:hover:scale-[1.02] sm:hover:-translate-y-1'
          }`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => fileInputRef.current?.click()}
          data-testid="upload-zone"
        >
          <div className="space-y-4 sm:space-y-6">
            <div className={`mx-auto w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br from-primary/20 to-primary/10 rounded-full flex items-center justify-center transition-all duration-300 mobile-performance-optimized ${
              dragOver ? 'scale-110' : ''
            }`}>
              <Upload className={`w-8 h-8 sm:w-10 sm:h-10 text-primary transition-all duration-300 ${
                dragOver ? 'scale-110' : ''
              }`} />
            </div>
            <div className="space-y-2">
              <p className="text-lg sm:text-xl font-semibold text-foreground">Drop your Form 16 here</p>
              <p className="text-sm sm:text-base text-muted-foreground px-2 sm:px-0">Supports PDF and image files (PNG, JPG) • Max 10MB</p>
            </div>
            <Button 
              type="button" 
              className="mobile-button-primary mobile-touch-feedback"
              data-testid="button-choose-file"
            >
              Choose File
            </Button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            className="hidden"
            onChange={handleFileInputChange}
            data-testid="input-file"
          />
        </div>

        {isProcessing && (
          <div className="mt-4 sm:mt-6 p-4 sm:p-6 bg-primary-light rounded-lg sm:rounded-xl border border-primary/20 mobile-slide-in mobile-performance-optimized" data-testid="processing-status">
            <div className="flex items-center space-x-3 mb-4">
              <div className="animate-spin rounded-full h-4 w-4 sm:h-5 sm:w-5 border-2 border-primary border-t-transparent"></div>
              <span className="font-medium text-primary text-sm sm:text-base mobile-fade-in">Processing your document...</span>
            </div>
            <div className="relative">
              <Progress value={progress} className="h-2 sm:h-3 transition-all duration-300" />
            </div>
            <p className="text-xs sm:text-sm text-primary/70 mt-2 mobile-fade-in">Extracting tax information using AI technology</p>
          </div>
        )}
      </div>
    </div>
  );
}
