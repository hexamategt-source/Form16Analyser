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
    const numericValue = parseFloat(value) || 0;
    onInputsChange({
      ...inputs,
      [field]: numericValue,
    });
  };

  const formatCurrency = (value: number) => {
    return value > 0 ? `₹${value.toLocaleString()}` : '';
  };

  return (
    <div className="card-elevated animate-slide-up">
      <div className="p-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <div className="bg-warning/10 text-warning p-2 rounded-lg">
              <TrendingUp className="w-6 h-6" />
            </div>
            <h3 className="text-2xl font-semibold text-foreground">Additional Investment Details</h3>
          </div>
          <div className="status-warning">Tax Savings</div>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-2 animate-stagger-in">
            <Label htmlFor="additional80C" className="text-sm font-medium animate-fade-in">Additional 80C Investments</Label>
            <Input
              id="additional80C"
              type="text"
              value={formatCurrency(inputs.additional80C)}
              onChange={(e) => handleInputChange('additional80C', e.target.value.replace(/[₹,]/g, ''))}
              placeholder="Enter amount"
              className="form-input transition-all duration-300 hover:scale-[1.02] focus:scale-[1.02]"
              data-testid="input-additional-80c"
            />
            <p className="text-xs text-muted-foreground animate-fade-in" style={{animationDelay: '0.2s'}}>PPF, ELSS, NSC, etc.</p>
          </div>

          <div className="space-y-2 animate-stagger-in">
            <Label htmlFor="homeLoanInterest" className="text-sm font-medium animate-fade-in">Home Loan Interest</Label>
            <Input
              id="homeLoanInterest"
              type="text"
              value={formatCurrency(inputs.homeLoanInterest)}
              onChange={(e) => handleInputChange('homeLoanInterest', e.target.value.replace(/[₹,]/g, ''))}
              placeholder="Enter amount"
              className="form-input transition-all duration-300 hover:scale-[1.02] focus:scale-[1.02]"
              data-testid="input-home-loan-interest"
            />
            <p className="text-xs text-muted-foreground animate-fade-in" style={{animationDelay: '0.2s'}}>Section 24(b) deduction</p>
          </div>

          <div className="space-y-2 animate-stagger-in">
            <Label htmlFor="employeeNpsContributions" className="text-sm font-medium animate-fade-in">Employee NPS Contributions</Label>
            <Input
              id="employeeNpsContributions"
              type="text"
              value={formatCurrency(inputs.employeeNpsContributions)}
              onChange={(e) => handleInputChange('employeeNpsContributions', e.target.value.replace(/[₹,]/g, ''))}
              placeholder="Enter amount"
              className="form-input transition-all duration-300 hover:scale-[1.02] focus:scale-[1.02]"
              data-testid="input-employee-nps-contributions"
            />
            <p className="text-xs text-muted-foreground animate-fade-in" style={{animationDelay: '0.2s'}}>Section 80CCD(1B) - max ₹50,000</p>
          </div>

          <div className="space-y-2 animate-stagger-in">
            <Label htmlFor="employerNpsContributions" className="text-sm font-medium animate-fade-in">Employer NPS Contributions</Label>
            <Input
              id="employerNpsContributions"
              type="text"
              value={formatCurrency(inputs.employerNpsContributions)}
              onChange={(e) => handleInputChange('employerNpsContributions', e.target.value.replace(/[₹,]/g, ''))}
              placeholder="Enter amount"
              className="form-input transition-all duration-300 hover:scale-[1.02] focus:scale-[1.02]"
              data-testid="input-employer-nps-contributions"
            />
            <p className="text-xs text-muted-foreground animate-fade-in" style={{animationDelay: '0.2s'}}>Section 80CCD(2) - allowed in both regimes</p>
          </div>

          <div className="space-y-2 animate-stagger-in">
            <Label htmlFor="employmentType" className="text-sm font-medium animate-fade-in">Employment Type</Label>
            <Select
              value={inputs.employmentType}
              onValueChange={(value: 'private' | 'government') => 
                onInputsChange({ ...inputs, employmentType: value })
              }
            >
              <SelectTrigger className="transition-all duration-300 hover:scale-[1.02] focus:scale-[1.02] hover:shadow-md" data-testid="select-employment-type">
                <SelectValue placeholder="Select employment type" />
              </SelectTrigger>
              <SelectContent className="animate-slide-down">
                <SelectItem value="private" className="transition-all duration-200 hover:bg-primary/10">Private Sector</SelectItem>
                <SelectItem value="government" className="transition-all duration-200 hover:bg-primary/10">Government Sector</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground animate-fade-in" style={{animationDelay: '0.2s'}}>
              NPS Cap: Private 10%, Government 14% of basic salary
            </p>
          </div>

          <div className="space-y-2 animate-stagger-in">
            <Label htmlFor="medicalInsurance" className="text-sm font-medium animate-fade-in">Medical Insurance Premium</Label>
            <Input
              id="medicalInsurance"
              type="text"
              value={formatCurrency(inputs.medicalInsurance)}
              onChange={(e) => handleInputChange('medicalInsurance', e.target.value.replace(/[₹,]/g, ''))}
              placeholder="Enter amount"
              className="form-input transition-all duration-300 hover:scale-[1.02] focus:scale-[1.02]"
              data-testid="input-medical-insurance"
            />
            <p className="text-xs text-muted-foreground animate-fade-in" style={{animationDelay: '0.2s'}}>Section 80D</p>
          </div>

          <div className="space-y-2 animate-stagger-in">
            <Label htmlFor="section80D" className="text-sm font-medium animate-fade-in">Other 80D Deductions</Label>
            <Input
              id="section80D"
              type="text"
              value={formatCurrency(inputs.section80D)}
              onChange={(e) => handleInputChange('section80D', e.target.value.replace(/[₹,]/g, ''))}
              placeholder="Enter amount"
              className="form-input transition-all duration-300 hover:scale-[1.02] focus:scale-[1.02]"
              data-testid="input-section-80d"
            />
            <p className="text-xs text-muted-foreground animate-fade-in" style={{animationDelay: '0.2s'}}>Health checkups, etc.</p>
          </div>

          <div className="space-y-2 animate-stagger-in">
            <Label htmlFor="section80G" className="text-sm font-medium animate-fade-in">Donations (80G)</Label>
            <Input
              id="section80G"
              type="text"
              value={formatCurrency(inputs.section80G)}
              onChange={(e) => handleInputChange('section80G', e.target.value.replace(/[₹,]/g, ''))}
              placeholder="Enter amount"
              className="form-input transition-all duration-300 hover:scale-[1.02] focus:scale-[1.02]"
              data-testid="input-section-80g"
            />
            <p className="text-xs text-muted-foreground animate-fade-in" style={{animationDelay: '0.2s'}}>Charitable donations</p>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-border animate-slide-up" style={{animationDelay: '0.8s'}}>
          <Button 
            className="btn-primary w-full sm:w-auto px-8 py-4 text-lg font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 animate-glow" 
            onClick={onCalculate}
            data-testid="button-calculate-tax"
          >
            <Calculator className="w-5 h-5 mr-2 animate-float" />
            Calculate Tax & Find Savings
          </Button>
          <p className="text-sm text-muted-foreground mt-2 animate-fade-in" style={{animationDelay: '1s'}}>AI will analyze your data and suggest the best tax regime</p>
        </div>
      </div>
    </div>
  );
}
