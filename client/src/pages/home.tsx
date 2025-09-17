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
      {/* Header */}
      <header className="bg-card border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-primary text-primary-foreground rounded-lg p-2">
                <Calculator className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground">Form 16 Tax Assistant</h1>
                <p className="text-sm text-muted-foreground">Refund and Regime Optimizer</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Use-case code</p>
              <p className="font-semibold text-foreground">10030</p>
            </div>
          </div>
        </div>
      </header>

      {/* Progress Steps */}
      <div className="bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-8">
              {steps.map((step) => {
                const status = getStepStatus(step.id);
                const Icon = step.icon;
                
                return (
                  <div key={step.id} className="flex items-center space-x-2">
                    <div 
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                        status === 'completed'
                          ? 'bg-green-600 text-white'
                          : status === 'active'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground'
                      }`}
                      data-testid={`step-${step.id}`}
                    >
                      {status === 'completed' ? (
                        <CheckCircle className="w-4 h-4" />
                      ) : (
                        step.id
                      )}
                    </div>
                    <span 
                      className={`text-sm font-medium ${
                        status === 'active' ? 'text-primary' : 
                        status === 'completed' ? 'text-green-600' : 'text-muted-foreground'
                      }`}
                    >
                      {step.name}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <Alert className="mb-6 border-destructive bg-destructive/10">
            <AlertDescription className="text-destructive">
              {error}
            </AlertDescription>
          </Alert>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Step 1: File Upload */}
            {currentStep >= 1 && (
              <>
                <FileUpload
                  onDataExtracted={handleDataExtracted}
                  onError={handleError}
                />
                
                {/* Demo Mode Skip Upload Button */}
                {isDemoMode && currentStep === 1 && (
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center space-y-4">
                        <p className="text-sm text-muted-foreground">
                          Demo Mode: Skip file upload and use sample data for testing
                        </p>
                        <Button 
                          onClick={handleSkipUpload}
                          className="bg-secondary text-secondary-foreground hover:bg-secondary/80"
                          data-testid="button-skip-upload"
                        >
                          <PlayCircle className="w-4 h-4 mr-2" />
                          Use Sample Data
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </>
            )}

            {/* Step 2 & 3: Data Extraction and Additional Inputs */}
            {currentStep >= 2 && (
              <>
                <DataExtraction
                  extractedText={extractedText}
                  extractedData={extractedData}
                  onDataChange={handleDataChange}
                />
                
                {currentStep >= 3 && (
                  <AdditionalInputs
                    inputs={additionalInputs}
                    onInputsChange={handleInputsChange}
                    onCalculate={handleCalculateTax}
                  />
                )}
              </>
            )}
          </div>

          {/* Right Column - Tax Calculation Results */}
          <div className="lg:col-span-1">
            {taxCalculation && (
              <TaxCalculation
                calculation={taxCalculation}
                extractedData={extractedData}
                additionalInputs={additionalInputs}
              />
            )}
          </div>
        </div>

        {/* Dashboard Charts Section */}
        {taxCalculation && currentStep >= 4 && (
          <div className="mt-8">
            <Dashboard
              calculation={taxCalculation}
              extractedData={extractedData}
              additionalInputs={additionalInputs}
            />
          </div>
        )}
      </main>
    </div>
  );
}
