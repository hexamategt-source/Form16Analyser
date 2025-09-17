import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
    <Card>
      <CardContent className="pt-6">
        <h3 className="text-lg font-semibold text-foreground mb-4">Additional Investment Details</h3>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="additional80C" className="text-sm font-medium">Additional 80C Investments</Label>
            <Input
              id="additional80C"
              type="text"
              value={formatCurrency(inputs.additional80C)}
              onChange={(e) => handleInputChange('additional80C', e.target.value.replace(/[₹,]/g, ''))}
              placeholder="Enter amount"
              data-testid="input-additional-80c"
            />
            <p className="text-xs text-muted-foreground">PPF, ELSS, NSC, etc.</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="homeLoanInterest" className="text-sm font-medium">Home Loan Interest</Label>
            <Input
              id="homeLoanInterest"
              type="text"
              value={formatCurrency(inputs.homeLoanInterest)}
              onChange={(e) => handleInputChange('homeLoanInterest', e.target.value.replace(/[₹,]/g, ''))}
              placeholder="Enter amount"
              data-testid="input-home-loan-interest"
            />
            <p className="text-xs text-muted-foreground">Section 24(b) deduction</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="employeeNpsContributions" className="text-sm font-medium">Employee NPS Contributions</Label>
            <Input
              id="employeeNpsContributions"
              type="text"
              value={formatCurrency(inputs.employeeNpsContributions)}
              onChange={(e) => handleInputChange('employeeNpsContributions', e.target.value.replace(/[₹,]/g, ''))}
              placeholder="Enter amount"
              data-testid="input-employee-nps-contributions"
            />
            <p className="text-xs text-muted-foreground">Section 80CCD(1B) - max ₹50,000</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="employerNpsContributions" className="text-sm font-medium">Employer NPS Contributions</Label>
            <Input
              id="employerNpsContributions"
              type="text"
              value={formatCurrency(inputs.employerNpsContributions)}
              onChange={(e) => handleInputChange('employerNpsContributions', e.target.value.replace(/[₹,]/g, ''))}
              placeholder="Enter amount"
              data-testid="input-employer-nps-contributions"
            />
            <p className="text-xs text-muted-foreground">Section 80CCD(2) - allowed in both regimes</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="employmentType" className="text-sm font-medium">Employment Type</Label>
            <Select
              value={inputs.employmentType}
              onValueChange={(value: 'private' | 'government') => 
                onInputsChange({ ...inputs, employmentType: value })
              }
            >
              <SelectTrigger data-testid="select-employment-type">
                <SelectValue placeholder="Select employment type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="private">Private Sector</SelectItem>
                <SelectItem value="government">Government Sector</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              NPS Cap: Private 10%, Government 14% of basic salary
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="medicalInsurance" className="text-sm font-medium">Medical Insurance Premium</Label>
            <Input
              id="medicalInsurance"
              type="text"
              value={formatCurrency(inputs.medicalInsurance)}
              onChange={(e) => handleInputChange('medicalInsurance', e.target.value.replace(/[₹,]/g, ''))}
              placeholder="Enter amount"
              data-testid="input-medical-insurance"
            />
            <p className="text-xs text-muted-foreground">Section 80D</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="section80D" className="text-sm font-medium">Other 80D Deductions</Label>
            <Input
              id="section80D"
              type="text"
              value={formatCurrency(inputs.section80D)}
              onChange={(e) => handleInputChange('section80D', e.target.value.replace(/[₹,]/g, ''))}
              placeholder="Enter amount"
              data-testid="input-section-80d"
            />
            <p className="text-xs text-muted-foreground">Health checkups, etc.</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="section80G" className="text-sm font-medium">Donations (80G)</Label>
            <Input
              id="section80G"
              type="text"
              value={formatCurrency(inputs.section80G)}
              onChange={(e) => handleInputChange('section80G', e.target.value.replace(/[₹,]/g, ''))}
              placeholder="Enter amount"
              data-testid="input-section-80g"
            />
            <p className="text-xs text-muted-foreground">Charitable donations</p>
          </div>
        </div>

        <Button 
          className="mt-6 bg-primary text-primary-foreground hover:bg-primary/90" 
          onClick={onCalculate}
          data-testid="button-calculate-tax"
        >
          Calculate Tax
        </Button>
      </CardContent>
    </Card>
  );
}
