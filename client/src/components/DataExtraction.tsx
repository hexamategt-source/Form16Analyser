import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { FileText, DollarSign, ArrowRight } from 'lucide-react';
import type { ExtractedData } from '@shared/schema';
import { useState, useCallback } from 'react';

interface DataExtractionProps {
  extractedText: string;
  extractedData: ExtractedData;
  onDataChange: (data: ExtractedData) => void;
  onNext?: () => void;
}

export function DataExtraction({ extractedText, extractedData, onDataChange, onNext }: DataExtractionProps) {
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [tempValues, setTempValues] = useState<Record<string, string>>({});

  // Format currency for display (Indian format with commas)
  const formatCurrency = useCallback((value: number): string => {
    if (value === 0) return '';
    return value.toLocaleString('en-IN');
  }, []);

  // Parse user input and handle currency formatting
  const handleInputChange = useCallback((field: keyof ExtractedData, value: string) => {
    // Store raw input for focused field
    setTempValues(prev => ({ ...prev, [field]: value }));
    
    // Clean and parse the value
    const cleanValue = value.replace(/[^0-9]/g, '');
    const numericValue = cleanValue ? parseInt(cleanValue, 10) : 0;
    
    // Update the actual state
    onDataChange({
      ...extractedData,
      [field]: numericValue,
    });
  }, [extractedData, onDataChange]);

  const handleFocus = useCallback((field: string) => {
    setFocusedField(field);
    // Set raw numeric value when focused
    const value = extractedData[field as keyof ExtractedData] as number;
    if (value > 0) {
      setTempValues(prev => ({ ...prev, [field]: value.toString() }));
    }
  }, [extractedData]);

  const handleBlur = useCallback((field: string) => {
    setFocusedField(null);
    // Clear temp value when unfocused
    setTempValues(prev => {
      const newValues = { ...prev };
      delete newValues[field];
      return newValues;
    });
  }, []);

  // Get display value for input
  const getDisplayValue = useCallback((field: keyof ExtractedData): string => {
    if (focusedField === field) {
      return tempValues[field] || '';
    }
    const value = extractedData[field] as number;
    return formatCurrency(value);
  }, [focusedField, tempValues, extractedData, formatCurrency]);

  return (
    <div className="space-professional mobile-scroll-container">
      {/* Professional Extracted Text Display - Mobile Optimized */}
      <div className="card-professional mobile-slide-in mobile-performance-optimized">
        <div className="card-spacing-mobile">
          <div className="flex items-center space-x-3 mb-4">
            <div className="bg-success/10 text-success p-2 rounded-lg touch-target">
              <FileText className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <h3 className="heading-subsection">Extracted Text</h3>
          </div>
          <ScrollArea className="h-32 sm:h-48 w-full rounded-lg sm:rounded-xl border bg-gradient-to-br from-muted/50 to-muted/30 p-3 sm:p-6 mobile-scroll-container">
            <pre 
              className="text-xs sm:text-sm text-foreground/80 whitespace-pre-wrap font-mono leading-relaxed break-words" 
              data-testid="text-extracted"
            >
              {extractedText || 'No text extracted yet. Please upload a Form 16 document to begin analysis.'}
            </pre>
          </ScrollArea>
        </div>
      </div>

      {/* Professional Financial Data Section - Mobile Optimized */}
      <div className="card-elevated mobile-slide-in mobile-performance-optimized">
        <div className="card-spacing-mobile">
          <div className="flex flex-col space-y-3 sm:flex-row sm:items-center sm:justify-between sm:space-y-0 mb-4 sm:mb-6">
            <div className="flex items-center space-x-3">
              <div className="bg-primary/10 text-primary p-2 rounded-lg touch-target">
                <DollarSign className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <h3 className="heading-subsection">Extracted Financial Data</h3>
            </div>
            <div className="status-success self-start sm:self-auto">AI Verified</div>
          </div>
          <div className="mobile-form-grid">
            <div className="mobile-input-container space-y-2 mobile-fade-in">
              <Label htmlFor="grossSalary" className="text-sm font-medium">Gross Salary</Label>
              <Input
                id="grossSalary"
                type="text"
                inputMode="numeric"
                pattern="[0-9,]*"
                value={getDisplayValue('grossSalary')}
                onChange={(e) => handleInputChange('grossSalary', e.target.value)}
                onFocus={() => handleFocus('grossSalary')}
                onBlur={() => handleBlur('grossSalary')}
                placeholder="Enter gross salary (e.g., 1200000)"
                className="form-input mobile-touch-feedback"
                data-testid="input-gross-salary"
              />
            </div>

            <div className="mobile-input-container space-y-2 mobile-fade-in">
              <Label htmlFor="basicSalary" className="text-sm font-medium">Basic Salary</Label>
              <Input
                id="basicSalary"
                type="text"
                inputMode="numeric"
                pattern="[0-9,]*"
                value={getDisplayValue('basicSalary')}
                onChange={(e) => handleInputChange('basicSalary', e.target.value)}
                onFocus={() => handleFocus('basicSalary')}
                onBlur={() => handleBlur('basicSalary')}
                placeholder="Enter basic salary (e.g., 800000)"
                className="form-input mobile-touch-feedback"
                data-testid="input-basic-salary"
              />
              <p className="text-xs text-muted-foreground">Required for accurate employer NPS calculations</p>
            </div>
            
            <div className="mobile-input-container space-y-2 mobile-fade-in">
              <Label htmlFor="tdsDeducted" className="text-sm font-medium">TDS Deducted</Label>
              <Input
                id="tdsDeducted"
                type="text"
                inputMode="numeric"
                pattern="[0-9,]*"
                value={getDisplayValue('tdsDeducted')}
                onChange={(e) => handleInputChange('tdsDeducted', e.target.value)}
                onFocus={() => handleFocus('tdsDeducted')}
                onBlur={() => handleBlur('tdsDeducted')}
                placeholder="Enter TDS amount (e.g., 120000)"
                className="form-input mobile-touch-feedback"
                data-testid="input-tds-deducted"
              />
            </div>
            
            <div className="mobile-input-container space-y-2 mobile-fade-in">
              <Label htmlFor="section80CDeductions" className="text-sm font-medium">Section 80C Deductions</Label>
              <Input
                id="section80CDeductions"
                type="text"
                inputMode="numeric"
                pattern="[0-9,]*"
                value={getDisplayValue('section80CDeductions')}
                onChange={(e) => handleInputChange('section80CDeductions', e.target.value)}
                onFocus={() => handleFocus('section80CDeductions')}
                onBlur={() => handleBlur('section80CDeductions')}
                placeholder="Enter 80C deductions (e.g., 100000)"
                className="form-input mobile-touch-feedback"
                data-testid="input-80c-deductions"
              />
            </div>
            
            <div className="mobile-input-container space-y-2 mobile-fade-in">
              <Label htmlFor="standardDeduction" className="text-sm font-medium">Standard Deduction</Label>
              <Input
                id="standardDeduction"
                type="text"
                inputMode="numeric"
                pattern="[0-9,]*"
                value={getDisplayValue('standardDeduction')}
                onChange={(e) => handleInputChange('standardDeduction', e.target.value)}
                onFocus={() => handleFocus('standardDeduction')}
                onBlur={() => handleBlur('standardDeduction')}
                placeholder="Enter standard deduction (e.g., 50000)"
                className="form-input mobile-touch-feedback"
                data-testid="input-standard-deduction"
              />
            </div>
            
            <div className="mobile-input-container space-y-2 mobile-fade-in">
              <Label htmlFor="allowances" className="text-sm font-medium">Allowances/Exemptions</Label>
              <Input
                id="allowances"
                type="text"
                inputMode="numeric"
                pattern="[0-9,]*"
                value={getDisplayValue('allowances')}
                onChange={(e) => handleInputChange('allowances', e.target.value)}
                onFocus={() => handleFocus('allowances')}
                onBlur={() => handleBlur('allowances')}
                placeholder="Enter allowances (e.g., 50000)"
                className="form-input mobile-touch-feedback"
                data-testid="input-allowances"
              />
            </div>
            
            <div className="mobile-input-container space-y-2 mobile-fade-in">
              <Label htmlFor="otherIncome" className="text-sm font-medium">Other Income</Label>
              <Input
                id="otherIncome"
                type="text"
                inputMode="numeric"
                pattern="[0-9,]*"
                value={getDisplayValue('otherIncome')}
                onChange={(e) => handleInputChange('otherIncome', e.target.value)}
                onFocus={() => handleFocus('otherIncome')}
                onBlur={() => handleBlur('otherIncome')}
                placeholder="Enter other income (e.g., 20000)"
                className="form-input mobile-touch-feedback"
                data-testid="input-other-income"
              />
            </div>
          </div>
          
          {/* Next Button */}
          {onNext && (
            <div className="mt-6 flex justify-center">
              <Button 
                onClick={onNext}
                className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 text-lg font-semibold rounded-lg shadow-lg transition-all duration-300 hover:shadow-xl"
                data-testid="button-next-step"
              >
                Continue to Additional Inputs
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
