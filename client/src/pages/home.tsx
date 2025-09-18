import { useState, useEffect } from 'react';
import { Calculator, CheckCircle, FileText, DollarSign, BarChart3, PlayCircle, Brain } from 'lucide-react';
import { FileUpload } from '@/components/FileUpload';
import { DataExtraction } from '@/components/DataExtraction';
import { AdditionalInputs } from '@/components/AdditionalInputs';
import { Dashboard } from '@/components/Dashboard';
import { SavedSessions } from '@/components/SavedSessions';
import { LLMConfiguration } from '@/components/LLMConfiguration';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { calculateTax, runAllTaxTests } from '@/lib/taxCalculation';
import { extractedDataSchema } from '@shared/schema';
import { autoSaveSession } from '@/lib/localStorage';
import { useToast } from '@/hooks/use-toast';
import type { ExtractedData, AdditionalInputs as AdditionalInputsType, TaxCalculation as TaxCalculationType, LLMConfiguration as LLMConfigurationType } from '@shared/schema';

const steps = [
  { id: 0, name: 'LLM Setup', icon: Brain },
  { id: 1, name: 'Upload Form 16', icon: FileText },
  { id: 2, name: 'Extract Data', icon: FileText },
  { id: 3, name: 'Additional Inputs', icon: DollarSign },
  { id: 4, name: 'Dashboard', icon: BarChart3 },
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
  const [currentStep, setCurrentStep] = useState(0);
  const [llmConfiguration, setLLMConfiguration] = useState<LLMConfigurationType>({
    isConfigured: false,
    skipLLM: false,
  });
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
  const [extractionMetadata, setExtractionMetadata] = useState<{
    method: 'llm' | 'regex' | 'manual';
    confidence: number;
    documentType?: 'form16a' | 'form16b' | 'invalid';
    validationIssues?: string[];
    llmProvider?: string;
  } | undefined>(undefined);
  const [uploadedFile, setUploadedFile] = useState<File | undefined>(undefined);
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
  const [taxCalculation, setTaxCalculation] = useState<TaxCalculationType | undefined>(undefined);
  const [error, setError] = useState<string>('');
  const { toast } = useToast();

  // Check for demo mode
  const isDemoMode = import.meta.env.VITE_DEMO_MODE === 'true' || 
    new URLSearchParams(window.location.search).get('demo') === '1' ||
    import.meta.env.DEV;

  // Expose tax testing function in development mode
  useEffect(() => {
    if (import.meta.env.DEV) {
      (window as any).runTaxTests = runAllTaxTests;
      (window as any).testMarginalRelief = () => {
        console.log('Testing corrected marginal relief calculations...');
        
        // Test case 1: ₹7,00,100 - should result in ₹100 tax
        const test1 = calculateTax(
          { grossSalary: 750100, basicSalary: 350000, tdsDeducted: 0, section80CDeductions: 0, standardDeduction: 50000, allowances: 0, otherIncome: 0 },
          { additional80C: 0, homeLoanInterest: 0, employeeNpsContributions: 0, employerNpsContributions: 0, medicalInsurance: 0, section80D: 0, section80G: 0, employmentType: 'private' }
        );
        console.log('₹7,00,100 test - Expected: ₹100, Actual:', test1.newRegime.taxPayable);
        
        // Test case 2: ₹7,10,000 - should result in ₹10,000 tax (capped at excess)
        const test2 = calculateTax(
          { grossSalary: 760000, basicSalary: 350000, tdsDeducted: 0, section80CDeductions: 0, standardDeduction: 50000, allowances: 0, otherIncome: 0 },
          { additional80C: 0, homeLoanInterest: 0, employeeNpsContributions: 0, employerNpsContributions: 0, medicalInsurance: 0, section80D: 0, section80G: 0, employmentType: 'private' }
        );
        console.log('₹7,10,000 test - Expected: ₹10,000, Actual:', test2.newRegime.taxPayable);
        
        // Test case 3: ₹7,50,000 - should result in ₹50,000 tax (capped at excess)
        const test3 = calculateTax(
          { grossSalary: 800000, basicSalary: 400000, tdsDeducted: 0, section80CDeductions: 0, standardDeduction: 50000, allowances: 0, otherIncome: 0 },
          { additional80C: 0, homeLoanInterest: 0, employeeNpsContributions: 0, employerNpsContributions: 0, medicalInsurance: 0, section80D: 0, section80G: 0, employmentType: 'private' }
        );
        console.log('₹7,50,000 test - Expected: ₹50,000, Actual:', test3.newRegime.taxPayable);
        
        console.log('Marginal relief test completed. All values should be capped at excess income above ₹7L.');
      };
      
      console.log('Development mode: Tax testing functions available as window.runTaxTests() and window.testMarginalRelief()');
    }
  }, []);

  const handleLLMConfigurationComplete = (config: LLMConfigurationType) => {
    setLLMConfiguration(config);
    setCurrentStep(1);
    setError('');
  };

  const handleLLMSkip = () => {
    const config: LLMConfigurationType = {
      isConfigured: false,
      skipLLM: true,
    };
    setLLMConfiguration(config);
    setCurrentStep(1);
    setError('');
  };

  const handleDataExtracted = (
    text: string, 
    data: ExtractedData, 
    metadata?: {
      method: 'llm' | 'regex' | 'manual';
      confidence: number;
      documentType?: 'form16a' | 'form16b' | 'invalid';
      validationIssues?: string[];
      llmProvider?: string;
    }
  ) => {
    setExtractedText(text);
    // Ensure all required fields are present with proper defaults via schema parsing
    const safeData = extractedDataSchema.parse(data);
    setExtractedData(prev => ({ ...prev, ...safeData }));
    setExtractionMetadata(metadata);
    setCurrentStep(2);
    setError('');
  };

  const handleRetryExtraction = async () => {
    if (!uploadedFile) {
      handleError('No file available for re-extraction. Please upload the file again.');
      return;
    }

    try {
      setCurrentStep(1); // Go back to upload step
      setError('');
      setExtractionMetadata(undefined);
      
      // Force re-upload processing
      const event = new Event('retry-extraction');
      // The FileUpload component will handle the re-processing
    } catch (error) {
      handleError('Failed to retry extraction. Please try uploading the file again.');
    }
  };

  const handleDataChange = (data: ExtractedData) => {
    setExtractedData(data);
  };

  const handleNextFromExtraction = () => {
    setCurrentStep(3);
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
      
      // Auto-save the session
      autoSaveSession(extractedData, additionalInputs, calculation);
    } catch (error) {
      setError('Failed to calculate tax. Please check your inputs.');
    }
  };

  const handleLoadSession = (loadedExtractedData: ExtractedData, loadedAdditionalInputs: AdditionalInputsType, loadedTaxCalculation?: TaxCalculationType) => {
    setExtractedData(loadedExtractedData);
    setAdditionalInputs(loadedAdditionalInputs);
    setExtractedText('Loaded from saved session');
    
    if (loadedTaxCalculation) {
      setTaxCalculation(loadedTaxCalculation);
      setCurrentStep(4);
    } else {
      // If no tax calculation, go to additional inputs step
      setCurrentStep(3);
    }
    
    // Note: Toast notification is handled by SavedSessions component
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
      {/* Clean Professional Header */}
      <header className="bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 shadow-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="bg-white/20 backdrop-blur-sm text-white rounded-2xl p-3 shadow-lg">
                <Calculator className="w-8 h-8" />
              </div>
              <div className="text-center sm:text-left">
                <h1 className="text-2xl sm:text-3xl font-bold text-white">Form 16 Tax Assistant</h1>
                <p className="text-blue-100 font-medium">Refund and Regime Optimizer</p>
              </div>
            </div>
            
            {/* Saved Sessions Access */}
            <div className="hidden sm:block">
              {(extractedData.grossSalary > 0 || currentStep > 0) && (
                <SavedSessions
                  extractedData={extractedData}
                  additionalInputs={additionalInputs}
                  taxCalculation={taxCalculation}
                  onLoadSession={handleLoadSession}
                />
              )}
            </div>
          </div>
          
          {/* Mobile Saved Sessions */}
          <div className="sm:hidden mt-4 flex justify-center">
            {(extractedData.grossSalary > 0 || currentStep > 0) && (
              <SavedSessions
                extractedData={extractedData}
                additionalInputs={additionalInputs}
                taxCalculation={taxCalculation}
                onLoadSession={handleLoadSession}
              />
            )}
          </div>
        </div>
      </header>

      {/* Clean Step Indicator */}
      <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-1 sm:py-2">
          <div className="flex items-center justify-center">
            <div className="flex items-center space-x-8">
              {steps.map((step, index) => {
                const status = getStepStatus(step.id);
                const Icon = step.icon;
                
                return (
                  <div key={step.id} className="flex items-center">
                    <div className="flex flex-col items-center space-y-2">
                      <div 
                        className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold transition-all duration-300 ${
                          status === 'completed'
                            ? 'bg-green-100 text-green-600 dark:bg-green-900 dark:text-green-300'
                            : status === 'active'
                            ? 'bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-300'
                            : 'bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-600'
                        }`}
                        data-testid={`step-${step.id}`}
                      >
                        {status === 'completed' ? (
                          <CheckCircle className="w-5 h-5" />
                        ) : status === 'active' ? (
                          <Icon className="w-5 h-5" />
                        ) : (
                          <span>{step.id}</span>
                        )}
                      </div>
                      <span className={`text-xs font-medium text-center ${
                        status === 'active' ? 'text-blue-600 dark:text-blue-300' : 
                        status === 'completed' ? 'text-green-600 dark:text-green-300' : 'text-gray-500 dark:text-gray-400'
                      }`}>
                        {step.name}
                      </span>
                    </div>
                    {index < steps.length - 1 && (
                      <div className="w-16 h-px mx-4 bg-gray-200 dark:bg-gray-700">
                        <div 
                          className={`h-full transition-all duration-500 ${
                            step.id < currentStep 
                              ? 'w-full bg-green-500' 
                              : 'w-0 bg-gray-200'
                          }`}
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

      {/* Dynamic Main Content - No Gap Layout */}
      <main className="w-full">
        {/* Error Alert - Direct positioning without wrapper gaps */}
        {error && (
          <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8 mb-4">
            <Alert className="border-destructive/20 bg-destructive-light text-destructive shadow-sm mobile-slide-in p-3 sm:p-4">
              <AlertDescription className="text-destructive font-medium text-sm sm:text-base break-words">
                {error}
              </AlertDescription>
            </Alert>
          </div>
        )}

        {/* Unified Content Container - Dynamic Height Based on Active Step */}
        <div className="w-full">
          {/* Step 0: LLM Configuration */}
          {currentStep === 0 && (
            <LLMConfiguration
              onConfigurationComplete={handleLLMConfigurationComplete}
              onSkip={handleLLMSkip}
            />
          )}

          {/* Step 1: File Upload */}
          {currentStep === 1 && (
            <div className="w-full animate-slide-up">
              <div className="max-w-4xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8 py-4 sm:py-6">
                <FileUpload
                  onDataExtracted={handleDataExtracted}
                  onError={handleError}
                  llmConfiguration={llmConfiguration}
                />
                
                {/* Demo Mode Skip Upload Button - Mobile Optimized */}
                {isDemoMode && (
                  <div className="card-featured mobile-slide-in mt-4">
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
            </div>
          )}

          {/* Step 2: Data Extraction */}
          {currentStep === 2 && (
            <div className="w-full animate-slide-in-right">
              <div className="max-w-4xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8 py-4 sm:py-6">
                <DataExtraction
                  extractedText={extractedText}
                  extractedData={extractedData}
                  onDataChange={handleDataChange}
                  onNext={handleNextFromExtraction}
                  llmConfiguration={llmConfiguration}
                  extractionMetadata={extractionMetadata}
                  onRetryExtraction={handleRetryExtraction}
                />
              </div>
            </div>
          )}

          {/* Step 3: Additional Inputs */}
          {currentStep === 3 && (
            <div className="w-full animate-slide-in-left">
              <div className="max-w-4xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8 py-4 sm:py-6">
                <AdditionalInputs
                  inputs={additionalInputs}
                  onInputsChange={handleInputsChange}
                  onCalculate={handleCalculateTax}
                />
              </div>
            </div>
          )}

          {/* Step 4: Dashboard - Now in Same Flow, No Gap */}
          {currentStep === 4 && taxCalculation && (
            <div className="w-full animate-slide-in">
              <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8 py-4 sm:py-6">
                <div className="text-center mb-4 sm:mb-6">
                  <h2 className="heading-section mb-2">Tax Analysis Dashboard</h2>
                  <p className="text-professional mobile-fade-in">Visual insights into your tax calculations and savings opportunities</p>
                </div>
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
