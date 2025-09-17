import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { ExtractedData } from '@shared/schema';

interface DataExtractionProps {
  extractedText: string;
  extractedData: ExtractedData;
  onDataChange: (data: ExtractedData) => void;
}

export function DataExtraction({ extractedText, extractedData, onDataChange }: DataExtractionProps) {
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
    <div className="space-y-6">
      {/* Extracted Text Display */}
      <Card>
        <CardContent className="pt-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Extracted Text</h3>
          <ScrollArea className="h-48 w-full rounded-md border bg-muted p-4">
            <pre 
              className="text-sm text-muted-foreground whitespace-pre-wrap" 
              data-testid="text-extracted"
            >
              {extractedText || 'No text extracted yet. Please upload a Form 16 document.'}
            </pre>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Extracted Financial Data */}
      <Card>
        <CardContent className="pt-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Extracted Financial Data</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="grossSalary" className="text-sm font-medium">Gross Salary</Label>
              <Input
                id="grossSalary"
                type="text"
                value={formatCurrency(extractedData.grossSalary)}
                onChange={(e) => handleInputChange('grossSalary', e.target.value.replace(/[₹,]/g, ''))}
                placeholder="Enter gross salary"
                data-testid="input-gross-salary"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="basicSalary" className="text-sm font-medium">Basic Salary</Label>
              <Input
                id="basicSalary"
                type="text"
                value={formatCurrency(extractedData.basicSalary)}
                onChange={(e) => handleInputChange('basicSalary', e.target.value.replace(/[₹,]/g, ''))}
                placeholder="Enter basic salary"
                data-testid="input-basic-salary"
              />
              <p className="text-xs text-muted-foreground">Required for accurate employer NPS calculations</p>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="tdsDeducted" className="text-sm font-medium">TDS Deducted</Label>
              <Input
                id="tdsDeducted"
                type="text"
                value={formatCurrency(extractedData.tdsDeducted)}
                onChange={(e) => handleInputChange('tdsDeducted', e.target.value.replace(/[₹,]/g, ''))}
                placeholder="Enter TDS amount"
                data-testid="input-tds-deducted"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="section80CDeductions" className="text-sm font-medium">Section 80C Deductions</Label>
              <Input
                id="section80CDeductions"
                type="text"
                value={formatCurrency(extractedData.section80CDeductions)}
                onChange={(e) => handleInputChange('section80CDeductions', e.target.value.replace(/[₹,]/g, ''))}
                placeholder="Enter 80C deductions"
                data-testid="input-80c-deductions"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="standardDeduction" className="text-sm font-medium">Standard Deduction</Label>
              <Input
                id="standardDeduction"
                type="text"
                value={formatCurrency(extractedData.standardDeduction)}
                onChange={(e) => handleInputChange('standardDeduction', e.target.value.replace(/[₹,]/g, ''))}
                placeholder="Enter standard deduction"
                data-testid="input-standard-deduction"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="allowances" className="text-sm font-medium">Allowances/Exemptions</Label>
              <Input
                id="allowances"
                type="text"
                value={formatCurrency(extractedData.allowances)}
                onChange={(e) => handleInputChange('allowances', e.target.value.replace(/[₹,]/g, ''))}
                placeholder="Enter allowances"
                data-testid="input-allowances"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="otherIncome" className="text-sm font-medium">Other Income</Label>
              <Input
                id="otherIncome"
                type="text"
                value={formatCurrency(extractedData.otherIncome)}
                onChange={(e) => handleInputChange('otherIncome', e.target.value.replace(/[₹,]/g, ''))}
                placeholder="Enter other income"
                data-testid="input-other-income"
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
