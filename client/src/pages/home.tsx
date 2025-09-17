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
    <div className="min-h-screen bg-background">
      {/* Professional Header */}
      <header className="gradient-primary shadow-xl border-b border-primary/10">
        <div className="container-professional py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4 animate-fade-in">
              <div className="relative">
                <div className="bg-white/20 backdrop-blur-sm text-white rounded-2xl p-3 shadow-lg">
                  <Calculator className="w-8 h-8" />
                </div>
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-success rounded-full border-2 border-white shadow-md animate-bounce-soft"></div>
              </div>
              <div>
                <h1 className="text-3xl sm:text-4xl font-bold text-white mb-1 text-balance">Form 16 Tax Assistant</h1>
                <div className="flex items-center space-x-2">
                  <span className="text-white/90 font-medium">Refund and Regime Optimizer</span>
                  <div className="status-success bg-white/20 text-white border-white/30">
                    AI-Powered
                  </div>
                </div>
              </div>
            </div>
            <div className="text-right animate-fade-in">
              <div className="bg-white/20 backdrop-blur-sm rounded-xl px-4 py-3 border border-white/20">
                <p className="text-xs text-white/80 font-medium tracking-wide uppercase">Use-case code</p>
                <p className="text-2xl font-bold text-white">10030</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Modern Progress Steps */}
      <div className="bg-gradient-to-r from-muted/50 to-accent/30 border-b border-border/50">
        <div className="container-professional py-6">
          <div className="flex items-center justify-center">
            <div className="flex items-center space-x-6 lg:space-x-8">
              {steps.map((step, index) => {
                const status = getStepStatus(step.id);
                const Icon = step.icon;
                const isNext = step.id === currentStep + 1;
                
                return (
                  <div key={step.id} className="flex items-center animate-stagger-in" style={{ animationDelay: `${index * 0.1}s` }}>
                    <div className="flex flex-col items-center space-y-2">
                      <div 
                        className={`progress-step ${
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
                          <CheckCircle className="w-5 h-5 animate-scale-in" />
                        ) : status === 'active' ? (
                          <Icon className="w-5 h-5 animate-float" />
                        ) : (
                          step.id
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
                      <div className="relative mx-4">
                        <div className="w-12 sm:w-16 h-1 rounded-full bg-muted" />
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
        </div>
      </div>

      {/* Professional Main Content */}
      <main className="container-professional section-professional">
        {error && (
          <Alert className="mb-8 border-destructive/20 bg-destructive-light text-destructive shadow-sm animate-slide-up">
            <AlertDescription className="text-destructive font-medium">
              {error}
            </AlertDescription>
          </Alert>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">
          {/* Left Column - Main Content */}
          <div className="lg:col-span-2 space-professional relative overflow-hidden">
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
                  
                  {/* Demo Mode Skip Upload Button */}
                  {isDemoMode && currentStep === 1 && (
                    <div className="card-featured animate-slide-up animate-glow">
                      <div className="p-6">
                        <div className="text-center space-y-4">
                          <div className="flex items-center justify-center space-x-2">
                            <div className="w-2 h-2 bg-primary rounded-full animate-bounce-soft" />
                            <p className="text-sm font-medium text-primary animate-fade-in">
                              Demo Mode: Skip file upload and use sample data for testing
                            </p>
                            <div className="w-2 h-2 bg-primary rounded-full animate-bounce-soft" style={{animationDelay: '0.5s'}} />
                          </div>
                          <Button 
                            onClick={handleSkipUpload}
                            className="btn-secondary shadow-md hover:shadow-lg transition-all duration-300 hover:scale-105 animate-float"
                            data-testid="button-skip-upload"
                          >
                            <PlayCircle className="w-4 h-4 mr-2 animate-pulse-slow" />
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

          {/* Right Column - Tax Calculation Results */}
          <div className="lg:col-span-1">
            <div className={`transition-all duration-700 ease-in-out ${
              taxCalculation 
                ? 'opacity-100 translate-y-0 scale-100' 
                : 'opacity-0 translate-y-8 scale-95'
            }`}>
              {taxCalculation && (
                <div className="animate-slide-up">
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

        {/* Professional Dashboard Charts Section */}
        <div className={`mt-12 transition-all duration-1000 ease-in-out ${
          taxCalculation && currentStep >= 4 
            ? 'opacity-100 translate-y-0 scale-100' 
            : 'opacity-0 translate-y-12 scale-95'
        }`}>
          {taxCalculation && currentStep >= 4 && (
            <div className="animate-scale-in">
              <div className="text-center mb-8">
                <h2 className="heading-section mb-2 animate-slide-down">Tax Analysis Dashboard</h2>
                <p className="text-professional animate-fade-in" style={{animationDelay: '0.2s'}}>Visual insights into your tax calculations and savings opportunities</p>
              </div>
              <div className="animate-slide-up" style={{animationDelay: '0.4s'}}>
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
