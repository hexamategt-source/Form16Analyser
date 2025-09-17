import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DollarSign, Calculator, TrendingUp } from 'lucide-react';
import type { AdditionalInputs } from '@shared/schema';

interface AdditionalInputsProps {
  inputs: AdditionalInputs;
  onInputsChange: (inputs: AdditionalInputs) => void;
  onCalculate: () => void;
}

export function AdditionalInputs({ inputs, onInputsChange, onCalculate }: AdditionalInputsProps) {
  const handleInputChange = (field: keyof AdditionalInputs, value: string) => {
    // Remove any non-numeric characters except decimal point
    const cleanValue = value.replace(/[^0-9.]/g, '');
    const numericValue = parseFloat(cleanValue) || 0;
    onInputsChange({
      ...inputs,
      [field]: numericValue,
    });
  };

  const formatDisplayValue = (value: number) => {
    return value > 0 ? value.toString() : '';
  };

  return (
    <div className="card-elevated mobile-slide-in mobile-performance-optimized">
      <div className="card-spacing-mobile">
        <div className="flex flex-col space-y-3 sm:flex-row sm:items-center sm:justify-between sm:space-y-0 mb-4 sm:mb-6">
          <div className="flex items-center space-x-3">
            <div className="bg-warning/10 text-warning p-2 rounded-lg touch-target">
              <TrendingUp className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <h3 className="heading-section">Additional Investment Details</h3>
          </div>
          <div className="status-warning self-start sm:self-auto">Tax Savings</div>
        </div>
        
        <div className="mobile-form-grid">
          <div className="mobile-input-container space-y-2 mobile-fade-in">
            <Label htmlFor="additional80C" className="text-sm font-medium">Additional 80C Investments</Label>
            <Input
              id="additional80C"
              type="number"
              value={formatDisplayValue(inputs.additional80C)}
              onChange={(e) => handleInputChange('additional80C', e.target.value)}
              placeholder="Enter amount (e.g., 50000)"
              className="form-input mobile-touch-feedback"
              data-testid="input-additional-80c"
            />
            <p className="text-xs text-muted-foreground">PPF, ELSS, NSC, etc.</p>
          </div>

          <div className="mobile-input-container space-y-2 mobile-fade-in">
            <Label htmlFor="homeLoanInterest" className="text-sm font-medium">Home Loan Interest</Label>
            <Input
              id="homeLoanInterest"
              type="number"
              value={formatDisplayValue(inputs.homeLoanInterest)}
              onChange={(e) => handleInputChange('homeLoanInterest', e.target.value)}
              placeholder="Enter amount (e.g., 200000)"
              className="form-input mobile-touch-feedback"
              data-testid="input-home-loan-interest"
            />
            <p className="text-xs text-muted-foreground">Section 24(b) deduction</p>
          </div>

          <div className="mobile-input-container space-y-2 mobile-fade-in">
            <Label htmlFor="employeeNpsContributions" className="text-sm font-medium">Employee NPS Contributions</Label>
            <Input
              id="employeeNpsContributions"
              type="number"
              value={formatDisplayValue(inputs.employeeNpsContributions)}
              onChange={(e) => handleInputChange('employeeNpsContributions', e.target.value)}
              placeholder="Enter amount (max 50000)"
              className="form-input mobile-touch-feedback"
              data-testid="input-employee-nps-contributions"
            />
            <p className="text-xs text-muted-foreground">Section 80CCD(1B) - max ₹50,000</p>
          </div>

          <div className="mobile-input-container space-y-2 mobile-fade-in">
            <Label htmlFor="employerNpsContributions" className="text-sm font-medium">Employer NPS Contributions</Label>
            <Input
              id="employerNpsContributions"
              type="number"
              value={formatDisplayValue(inputs.employerNpsContributions)}
              onChange={(e) => handleInputChange('employerNpsContributions', e.target.value)}
              placeholder="Enter amount"
              className="form-input mobile-touch-feedback"
              data-testid="input-employer-nps-contributions"
            />
            <p className="text-xs text-muted-foreground">Section 80CCD(2) - allowed in both regimes</p>
          </div>

          <div className="mobile-input-container space-y-2 mobile-fade-in">
            <Label htmlFor="employmentType" className="text-sm font-medium">Employment Type</Label>
            <Select
              value={inputs.employmentType}
              onValueChange={(value: 'private' | 'government') => 
                onInputsChange({ ...inputs, employmentType: value })
              }
            >
              <SelectTrigger className="form-input mobile-touch-feedback touch-target" data-testid="select-employment-type">
                <SelectValue placeholder="Select employment type" />
              </SelectTrigger>
              <SelectContent className="mobile-slide-in">
                <SelectItem value="private" className="touch-target mobile-touch-feedback">Private Sector</SelectItem>
                <SelectItem value="government" className="touch-target mobile-touch-feedback">Government Sector</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              NPS Cap: Private 10%, Government 14% of basic salary
            </p>
          </div>

          <div className="mobile-input-container space-y-2 mobile-fade-in">
            <Label htmlFor="medicalInsurance" className="text-sm font-medium">Medical Insurance Premium</Label>
            <Input
              id="medicalInsurance"
              type="number"
              value={formatDisplayValue(inputs.medicalInsurance)}
              onChange={(e) => handleInputChange('medicalInsurance', e.target.value)}
              placeholder="Enter amount (e.g., 25000)"
              className="form-input mobile-touch-feedback"
              data-testid="input-medical-insurance"
            />
            <p className="text-xs text-muted-foreground">Section 80D</p>
          </div>

          <div className="mobile-input-container space-y-2 mobile-fade-in">
            <Label htmlFor="section80D" className="text-sm font-medium">Other 80D Deductions</Label>
            <Input
              id="section80D"
              type="number"
              value={formatDisplayValue(inputs.section80D)}
              onChange={(e) => handleInputChange('section80D', e.target.value)}
              placeholder="Enter amount (e.g., 5000)"
              className="form-input mobile-touch-feedback"
              data-testid="input-section-80d"
            />
            <p className="text-xs text-muted-foreground">Health checkups, etc.</p>
          </div>

          <div className="mobile-input-container space-y-2 mobile-fade-in">
            <Label htmlFor="section80G" className="text-sm font-medium">Donations (80G)</Label>
            <Input
              id="section80G"
              type="number"
              value={formatDisplayValue(inputs.section80G)}
              onChange={(e) => handleInputChange('section80G', e.target.value)}
              placeholder="Enter amount (e.g., 10000)"
              className="form-input mobile-touch-feedback"
              data-testid="input-section-80g"
            />
            <p className="text-xs text-muted-foreground">Charitable donations</p>
          </div>
        </div>

        <div className="mobile-form-actions">
          <Button 
            className="mobile-button-primary text-lg font-semibold" 
            onClick={onCalculate}
            data-testid="button-calculate-tax"
          >
            <Calculator className="w-5 h-5 mr-2" />
            Calculate Tax & Find Savings
          </Button>
          <p className="text-sm text-muted-foreground mt-2">AI will analyze your data and suggest the best tax regime</p>
        </div>
      </div>
    </div>
  );
}
