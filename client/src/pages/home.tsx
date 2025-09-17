import { useState } from 'react';
import { Calculator, CheckCircle, FileText, DollarSign, BarChart3, PlayCircle } from 'lucide-react';
import { FileUpload } from '@/components/FileUpload';
import { DataExtraction } from '@/components/DataExtraction';
import { AdditionalInputs } from '@/components/AdditionalInputs';
import { TaxCalculation } from '@/components/TaxCalculation';
import { Dashboard } from '@/components/Dashboard';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { calculateTax } from '@/lib/taxCalculation';
import { extractedDataSchema } from '@shared/schema';
import type { ExtractedData, AdditionalInputs as AdditionalInputsType, TaxCalculation as TaxCalculationType } from '@shared/schema';

const steps = [
  { id: 1, name: 'Upload Form 16', icon: FileText },
  { id: 2, name: 'Extract Data', icon: FileText },
  { id: 3, name: 'Additional Inputs', icon: DollarSign },
  { id: 4, name: 'Tax Calculation', icon: Calculator },
  { id: 5, name: 'Dashboard', icon: BarChart3 },
];

// Sample data for demo mode
const sampleData: ExtractedData = {
  grossSalary: 1200000,
  basicSalary: 800000, // Sample basic salary for NPS calculations
  tdsDeducted: 120000,
  section80CDeductions: 100000,
  standardDeduction: 50000,
  allowances: 50000,
  otherIncome: 20000,
};

export default function Home() {
  const [currentStep, setCurrentStep] = useState(1);
  const [extractedText, setExtractedText] = useState('');
  const [extractedData, setExtractedData] = useState<ExtractedData>({
    grossSalary: 0,
    basicSalary: 0,
    tdsDeducted: 0,
    section80CDeductions: 0,
    standardDeduction: 50000,
    allowances: 0,
    otherIncome: 0,
  });
  const [additionalInputs, setAdditionalInputs] = useState<AdditionalInputsType>({
    additional80C: 0,
    homeLoanInterest: 0,
    employeeNpsContributions: 0,
    employerNpsContributions: 0,
    employmentType: 'private' as const,
    medicalInsurance: 0,
    section80D: 0,
    section80G: 0,
  });
  const [taxCalculation, setTaxCalculation] = useState<TaxCalculationType | null>(null);
  const [error, setError] = useState<string>('');

  // Check for demo mode
  const isDemoMode = import.meta.env.VITE_DEMO_MODE === 'true' || 
    new URLSearchParams(window.location.search).get('demo') === '1';

  const handleDataExtracted = (text: string, data: ExtractedData) => {
    setExtractedText(text);
    // Ensure all required fields are present with proper defaults via schema parsing
    const safeData = extractedDataSchema.parse(data);
    setExtractedData(prev => ({ ...prev, ...safeData }));
    setCurrentStep(2);
    setError('');
  };

  const handleDataChange = (data: ExtractedData) => {
    setExtractedData(data);
    if (currentStep < 3) setCurrentStep(3);
  };

  const handleInputsChange = (inputs: AdditionalInputsType) => {
    setAdditionalInputs(inputs);
  };

  const handleCalculateTax = () => {
    try {
      const calculation = calculateTax(extractedData, additionalInputs);
      setTaxCalculation(calculation);
      setCurrentStep(4);
      setError('');
    } catch (error) {
      setError('Failed to calculate tax. Please check your inputs.');
    }
  };

  const handleError = (errorMessage: string) => {
    setError(errorMessage);
  };

  const handleSkipUpload = () => {
    setExtractedText('Sample data loaded for demo purposes');
    setExtractedData(sampleData);
    setCurrentStep(3);
    setError('');
  };

  const getStepStatus = (stepId: number) => {
    if (stepId < currentStep) return 'completed';
    if (stepId === currentStep) return 'active';
    return 'inactive';
  };

  return (
    <div className="min-h-screen bg-background mobile-safe-area">
      {/* Professional Header - Mobile Optimized */}
      <header className="gradient-primary shadow-xl border-b border-primary/10">
        <div className="container-professional py-4 sm:py-6">
          <div className="flex flex-col space-y-4 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
            <div className="flex items-center space-x-3 sm:space-x-4 mobile-fade-in">
              <div className="relative">
                <div className="bg-white/20 backdrop-blur-sm text-white rounded-xl sm:rounded-2xl p-2.5 sm:p-3 shadow-lg touch-target">
                  <Calculator className="w-6 h-6 sm:w-8 sm:h-8" />
                </div>
                <div className="absolute -top-0.5 -right-0.5 sm:-top-1 sm:-right-1 w-3 h-3 sm:w-4 sm:h-4 bg-success rounded-full border border-white sm:border-2 shadow-md animate-bounce-soft"></div>
              </div>
              <div className="flex-1 min-w-0">
                <h1 className="heading-hero text-white mb-1">Form 16 Tax Assistant</h1>
                <div className="flex flex-col space-y-1 sm:flex-row sm:items-center sm:space-y-0 sm:space-x-2">
                  <span className="text-white/90 font-medium text-sm sm:text-base">Refund and Regime Optimizer</span>
                  <div className="status-success bg-white/20 text-white border-white/30 text-xs px-2 py-1 self-start sm:self-auto">
                    AI-Powered
                  </div>
                </div>
              </div>
            </div>
            <div className="text-center sm:text-right mobile-fade-in">
              <div className="bg-white/20 backdrop-blur-sm rounded-lg sm:rounded-xl px-3 py-2 sm:px-4 sm:py-3 border border-white/20">
                <p className="text-xs text-white/80 font-medium tracking-wide uppercase">Use-case code</p>
                <p className="text-xl sm:text-2xl font-bold text-white">10030</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Modern Progress Steps - Mobile Optimized */}
      <div className="bg-gradient-to-r from-muted/50 to-accent/30 border-b border-border/50">
        <div className="container-professional py-4 sm:py-6">
          {/* Mobile Step Overview */}
          <div className="mobile-only mb-4">
            <div className="text-center">
              <p className="text-sm font-medium text-muted-foreground mb-1">
                Step {currentStep} of {steps.length}
              </p>
              <p className="text-base font-semibold text-foreground">
                {steps.find(s => s.id === currentStep)?.name}
              </p>
            </div>
          </div>
          
          {/* Desktop Progress Steps */}
          <div className="hidden sm:flex items-center justify-center">
            <div className="flex items-center space-x-4 md:space-x-6 lg:space-x-8">
              {steps.map((step, index) => {
                const status = getStepStatus(step.id);
                const Icon = step.icon;
                const isNext = step.id === currentStep + 1;
                
                return (
                  <div key={step.id} className="flex items-center mobile-performance-optimized animate-stagger-in" style={{ animationDelay: `${index * 0.1}s` }}>
                    <div className="flex flex-col items-center space-y-2">
                      <div 
                        className={`progress-step touch-target ${
                          status === 'completed'
                            ? 'progress-step-completed animate-scale-in'
                            : status === 'active'
                            ? 'progress-step-active animate-pulse-slow'
                            : isNext
                            ? 'progress-step-inactive animate-bounce-soft'
                            : 'progress-step-inactive'
                        }`}
                        data-testid={`step-${step.id}`}
                      >
                        {status === 'completed' ? (
                          <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 animate-scale-in" />
                        ) : status === 'active' ? (
                          <Icon className="w-4 h-4 sm:w-5 sm:h-5 animate-float" />
                        ) : (
                          <span className="text-xs sm:text-sm font-bold">{step.id}</span>
                        )}
                      </div>
                      <span 
                        className={`text-xs font-medium text-center max-w-16 transition-all duration-500 ${
                          status === 'active' ? 'text-primary animate-pulse-slow' : 
                          status === 'completed' ? 'text-success' : 'text-muted-foreground'
                        }`}
                      >
                        {step.name}
                      </span>
                    </div>
                    {index < steps.length - 1 && (
                      <div className="relative mx-2 sm:mx-4">
                        <div className="w-8 sm:w-12 md:w-16 h-1 rounded-full bg-muted" />
                        <div 
                          className={`absolute top-0 left-0 h-1 rounded-full transition-all duration-700 ease-out progress-line ${
                            step.id < currentStep 
                              ? 'w-full bg-gradient-to-r from-success to-success/80 shadow-sm animate-slide-in-right' 
                              : 'w-0 bg-primary'
                          }`}
                          style={{
                            animationDelay: `${index * 0.2 + 0.3}s`
                          }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          
          {/* Mobile Linear Progress Bar */}
          <div className="mobile-only">
            <div className="w-full bg-muted/30 rounded-full h-2 overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-primary to-primary/80 rounded-full transition-all duration-700 ease-out"
                style={{ width: `${(currentStep / steps.length) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Professional Main Content - Mobile Optimized */}
      <main className="container-professional section-professional mobile-scroll-container">
        {error && (
          <Alert className="mb-6 sm:mb-8 border-destructive/20 bg-destructive-light text-destructive shadow-sm mobile-slide-in p-4 sm:p-6">
            <AlertDescription className="text-destructive font-medium text-sm sm:text-base break-words">
              {error}
            </AlertDescription>
          </Alert>
        )}

        <div className="mobile-card-stack lg:grid lg:grid-cols-3 lg:gap-8 xl:gap-12">
          {/* Left Column - Main Content */}
          <div className="lg:col-span-2 space-professional relative overflow-hidden mobile-performance-optimized">
            {/* Step 1: File Upload */}
            <div className={`transition-all duration-700 ease-in-out ${
              currentStep === 1 
                ? 'opacity-100 translate-x-0 scale-100' 
                : currentStep > 1 
                  ? 'opacity-0 -translate-x-8 scale-95 pointer-events-none'
                  : 'opacity-0 translate-x-8 scale-95 pointer-events-none'
            }`}>
              {(currentStep === 1 || currentStep > 1) && (
                <div className="animate-slide-up">
                  <FileUpload
                    onDataExtracted={handleDataExtracted}
                    onError={handleError}
                  />
                  
                  {/* Demo Mode Skip Upload Button - Mobile Optimized */}
                  {isDemoMode && currentStep === 1 && (
                    <div className="card-featured mobile-slide-in">
                      <div className="card-spacing-mobile">
                        <div className="text-center space-y-4">
                          <div className="flex items-center justify-center space-x-2">
                            <div className="w-2 h-2 bg-primary rounded-full animate-bounce-soft" />
                            <p className="text-sm font-medium text-primary mobile-fade-in break-words">
                              Demo Mode: Skip file upload and use sample data for testing
                            </p>
                            <div className="w-2 h-2 bg-primary rounded-full animate-bounce-soft" style={{animationDelay: '0.5s'}} />
                          </div>
                          <Button 
                            onClick={handleSkipUpload}
                            className="mobile-button-secondary mobile-touch-feedback"
                            data-testid="button-skip-upload"
                          >
                            <PlayCircle className="w-4 h-4 mr-2" />
                            Use Sample Data
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Step 2: Data Extraction */}
            <div className={`transition-all duration-700 ease-in-out ${
              currentStep === 2 
                ? 'opacity-100 translate-x-0 scale-100' 
                : currentStep > 2 
                  ? 'opacity-0 -translate-x-8 scale-95'
                  : 'opacity-0 translate-x-8 scale-95'
            } ${currentStep !== 2 && currentStep < 2 ? 'absolute inset-0 pointer-events-none' : ''} ${
              currentStep > 2 ? 'pointer-events-none' : ''
            }`}>
              {currentStep >= 2 && (
                <div className="animate-slide-in-right">
                  <DataExtraction
                    extractedText={extractedText}
                    extractedData={extractedData}
                    onDataChange={handleDataChange}
                  />
                </div>
              )}
            </div>

            {/* Step 3: Additional Inputs */}
            <div className={`transition-all duration-700 ease-in-out ${
              currentStep === 3 
                ? 'opacity-100 translate-x-0 scale-100' 
                : currentStep > 3 
                  ? 'opacity-0 -translate-x-8 scale-95'
                  : 'opacity-0 translate-x-8 scale-95'
            } ${currentStep !== 3 && currentStep < 3 ? 'absolute inset-0 pointer-events-none' : ''} ${
              currentStep > 3 ? 'pointer-events-none' : ''
            }`}>
              {currentStep >= 3 && (
                <div className="animate-slide-in-left">
                  <AdditionalInputs
                    inputs={additionalInputs}
                    onInputsChange={handleInputsChange}
                    onCalculate={handleCalculateTax}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Tax Calculation Results - Mobile Optimized */}
          <div className="lg:col-span-1">
            <div className={`transition-all duration-700 ease-in-out mobile-performance-optimized ${
              taxCalculation 
                ? 'opacity-100 translate-y-0 scale-100' 
                : 'opacity-0 translate-y-4 sm:translate-y-8 scale-95'
            }`}>
              {taxCalculation && (
                <div className="mobile-slide-in">
                  <TaxCalculation
                    calculation={taxCalculation}
                    extractedData={extractedData}
                    additionalInputs={additionalInputs}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Professional Dashboard Charts Section - Mobile Optimized */}
        <div className={`mt-8 sm:mt-12 transition-all duration-1000 ease-in-out mobile-performance-optimized ${
          taxCalculation && currentStep >= 4 
            ? 'opacity-100 translate-y-0 scale-100' 
            : 'opacity-0 translate-y-8 sm:translate-y-12 scale-95'
        }`}>
          {taxCalculation && currentStep >= 4 && (
            <div className="mobile-slide-in">
              <div className="text-center mb-6 sm:mb-8">
                <h2 className="heading-section mb-2">Tax Analysis Dashboard</h2>
                <p className="text-professional mobile-fade-in">Visual insights into your tax calculations and savings opportunities</p>
              </div>
              <div className="mobile-chart-container">
                <Dashboard
                  calculation={taxCalculation}
                  extractedData={extractedData}
                  additionalInputs={additionalInputs}
                />
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
