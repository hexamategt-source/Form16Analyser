import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { FileText, DollarSign, ArrowRight } from 'lucide-react';
import type { ExtractedData } from '@shared/schema';

interface DataExtractionProps {
  extractedText: string;
  extractedData: ExtractedData;
  onDataChange: (data: ExtractedData) => void;
  onNext?: () => void;
}

export function DataExtraction({ extractedText, extractedData, onDataChange, onNext }: DataExtractionProps) {
  const handleInputChange = (field: keyof ExtractedData, value: string) => {
    const numericValue = parseFloat(value) || 0;
    onDataChange({
      ...extractedData,
      [field]: numericValue,
    });
  };

  const formatCurrency = (value: number) => {
    return value > 0 ? `₹${value.toLocaleString()}` : '';
  };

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
                value={formatCurrency(extractedData.grossSalary)}
                onChange={(e) => handleInputChange('grossSalary', e.target.value.replace(/[₹,]/g, ''))}
                placeholder="Enter gross salary"
                className="form-input mobile-touch-feedback"
                data-testid="input-gross-salary"
              />
            </div>

            <div className="mobile-input-container space-y-2 mobile-fade-in">
              <Label htmlFor="basicSalary" className="text-sm font-medium">Basic Salary</Label>
              <Input
                id="basicSalary"
                type="text"
                value={formatCurrency(extractedData.basicSalary)}
                onChange={(e) => handleInputChange('basicSalary', e.target.value.replace(/[₹,]/g, ''))}
                placeholder="Enter basic salary"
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
                value={formatCurrency(extractedData.tdsDeducted)}
                onChange={(e) => handleInputChange('tdsDeducted', e.target.value.replace(/[₹,]/g, ''))}
                placeholder="Enter TDS amount"
                className="form-input mobile-touch-feedback"
                data-testid="input-tds-deducted"
              />
            </div>
            
            <div className="mobile-input-container space-y-2 mobile-fade-in">
              <Label htmlFor="section80CDeductions" className="text-sm font-medium">Section 80C Deductions</Label>
              <Input
                id="section80CDeductions"
                type="text"
                value={formatCurrency(extractedData.section80CDeductions)}
                onChange={(e) => handleInputChange('section80CDeductions', e.target.value.replace(/[₹,]/g, ''))}
                placeholder="Enter 80C deductions"
                className="form-input mobile-touch-feedback"
                data-testid="input-80c-deductions"
              />
            </div>
            
            <div className="mobile-input-container space-y-2 mobile-fade-in">
              <Label htmlFor="standardDeduction" className="text-sm font-medium">Standard Deduction</Label>
              <Input
                id="standardDeduction"
                type="text"
                value={formatCurrency(extractedData.standardDeduction)}
                onChange={(e) => handleInputChange('standardDeduction', e.target.value.replace(/[₹,]/g, ''))}
                placeholder="Enter standard deduction"
                className="form-input mobile-touch-feedback"
                data-testid="input-standard-deduction"
              />
            </div>
            
            <div className="mobile-input-container space-y-2 mobile-fade-in">
              <Label htmlFor="allowances" className="text-sm font-medium">Allowances/Exemptions</Label>
              <Input
                id="allowances"
                type="text"
                value={formatCurrency(extractedData.allowances)}
                onChange={(e) => handleInputChange('allowances', e.target.value.replace(/[₹,]/g, ''))}
                placeholder="Enter allowances"
                className="form-input mobile-touch-feedback"
                data-testid="input-allowances"
              />
            </div>
            
            <div className="mobile-input-container space-y-2 mobile-fade-in">
              <Label htmlFor="otherIncome" className="text-sm font-medium">Other Income</Label>
              <Input
                id="otherIncome"
                type="text"
                value={formatCurrency(extractedData.otherIncome)}
                onChange={(e) => handleInputChange('otherIncome', e.target.value.replace(/[₹,]/g, ''))}
                placeholder="Enter other income"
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
