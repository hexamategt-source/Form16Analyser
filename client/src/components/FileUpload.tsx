import { useState, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Upload, FileText, Image } from 'lucide-react';
import { processFile } from '@/lib/dataExtraction';
import type { ExtractedData } from '@shared/schema';

interface FileUploadProps {
  onDataExtracted: (text: string, data: ExtractedData) => void;
  onError: (error: string) => void;
}

export function FileUpload({ onDataExtracted, onError }: FileUploadProps) {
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
      const { text, data } = await processFile(file);
      setProgress(80);
      
      setTimeout(() => {
        setProgress(100);
        onDataExtracted(text, data);
        setIsProcessing(false);
        setProgress(0);
      }, 500);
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
    <div className="card-professional animate-slide-up">
      <div className="p-8">
        <div className="flex items-center space-x-3 mb-6">
          <div className="bg-primary/10 text-primary p-2 rounded-lg">
            <Upload className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-semibold text-foreground">Step 1: Upload Form 16</h2>
        </div>
        
        <div
          className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all duration-500 ease-out ${
            dragOver
              ? 'border-primary bg-primary/10 scale-105 shadow-lg animate-pulse-slow'
              : 'border-border hover:border-primary hover:bg-primary/5 hover:shadow-md hover:scale-[1.02] hover:-translate-y-1'
          } will-change-transform`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => fileInputRef.current?.click()}
          data-testid="upload-zone"
        >
          <div className="space-y-6">
            <div className={`mx-auto w-20 h-20 bg-gradient-to-br from-primary/20 to-primary/10 rounded-full flex items-center justify-center transition-all duration-300 ${
              dragOver ? 'animate-pulse-slow scale-110' : 'animate-float'
            }`}>
              <Upload className={`w-10 h-10 text-primary transition-all duration-300 ${
                dragOver ? 'animate-bounce-soft scale-110' : ''
              }`} />
            </div>
            <div>
              <p className="text-xl font-semibold text-foreground mb-2">Drop your Form 16 here</p>
              <p className="text-muted-foreground">Supports PDF and image files (PNG, JPG) • Max 10MB</p>
            </div>
            <Button 
              type="button" 
              className="btn-primary px-8 py-3 text-base hover:scale-105 transition-all duration-300 animate-shimmer hover:animate-glow"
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
          <div className="mt-6 p-6 bg-primary-light rounded-xl border border-primary/20 animate-slide-up animate-shimmer" data-testid="processing-status">
            <div className="flex items-center space-x-3 mb-4">
              <div className="animate-spin rounded-full h-5 w-5 border-2 border-primary border-t-transparent animate-pulse-slow"></div>
              <span className="font-medium text-primary animate-fade-in">Processing your document...</span>
            </div>
            <div className="relative">
              <Progress value={progress} className="h-3 transition-all duration-300" />
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer rounded-full"></div>
            </div>
            <p className="text-xs text-primary/70 mt-2 animate-fade-in" style={{animationDelay: '0.3s'}}>Extracting tax information using AI technology</p>
          </div>
        )}
      </div>
    </div>
  );
}
