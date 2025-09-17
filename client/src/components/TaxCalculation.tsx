import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, TrendingUp, TrendingDown, DollarSign, Receipt, HandCoins, BarChart3 } from 'lucide-react';
import type { TaxCalculation, ExtractedData, AdditionalInputs } from '@shared/schema';
import { getTaxSavingTips } from '@/lib/taxCalculation';

interface TaxCalculationProps {
  calculation: TaxCalculation;
  extractedData: ExtractedData;
  additionalInputs: AdditionalInputs;
}

export function TaxCalculation({ calculation, extractedData, additionalInputs }: TaxCalculationProps) {
  const taxSavingTips = getTaxSavingTips(extractedData, additionalInputs);
  
  const formatCurrency = (amount: number) => {
    return `₹${Math.abs(amount).toLocaleString()}`;
  };

  const totalIncome = extractedData.grossSalary + extractedData.otherIncome;
  const totalDeductions = extractedData.section80CDeductions + additionalInputs.additional80C + 
    additionalInputs.homeLoanInterest + additionalInputs.employeeNpsContributions + additionalInputs.employerNpsContributions + 
    additionalInputs.medicalInsurance + additionalInputs.section80D + additionalInputs.section80G;

  return (
    <div className="space-professional">
      {/* Professional Tax Regime Comparison */}
      <Card className="card-featured animate-slide-up">
        <CardContent className="p-8">
          <div className="flex items-center space-x-3 mb-6">
            <div className="bg-primary/10 text-primary p-2 rounded-lg">
              <BarChart3 className="w-6 h-6" />
            </div>
            <h3 className="text-2xl font-semibold text-foreground">Tax Regime Comparison</h3>
          </div>
          
          {/* Old Regime Card */}
          <div className="mb-6 p-6 rounded-xl bg-gradient-to-br from-success-light to-success/5 border border-success/20 shadow-sm" data-testid="card-old-regime">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-5 h-5 text-success" />
                <h4 className="text-lg font-semibold text-foreground">Old Regime</h4>
              </div>
              <div className="status-success animate-pulse-slow">With Deductions</div>
            </div>
            <div className="space-y-4">
              <div className="flex justify-between items-center py-2">
                <span className="text-muted-foreground font-medium">Taxable Income:</span>
                <span className="text-lg font-semibold text-foreground" data-testid="text-old-taxable-income">
                  {formatCurrency(calculation.oldRegime.taxableIncome)}
                </span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-muted-foreground font-medium">Tax Payable:</span>
                <span className="text-lg font-semibold text-foreground" data-testid="text-old-tax-payable">
                  {formatCurrency(calculation.oldRegime.taxPayable)}
                </span>
              </div>
              <div className={`flex justify-between items-center py-3 px-4 rounded-lg font-semibold ${
                calculation.oldRegime.isRefund 
                  ? 'bg-success/10 text-success border border-success/20' 
                  : 'bg-destructive/10 text-destructive border border-destructive/20'
              }`}>
                <div className="flex items-center space-x-2">
                  {calculation.oldRegime.isRefund ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                  <span>After TDS:</span>
                </div>
                <span className="text-lg" data-testid="text-old-after-tds">
                  {formatCurrency(calculation.oldRegime.afterTDS)} {calculation.oldRegime.isRefund ? 'Refund' : 'Due'}
                </span>
              </div>
            </div>
          </div>

          {/* New Regime Card */}
          <div className="mb-6 p-6 rounded-xl bg-gradient-to-br from-warning-light to-warning/5 border border-warning/20 shadow-sm" data-testid="card-new-regime">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <Receipt className="w-5 h-5 text-warning" />
                <h4 className="text-lg font-semibold text-foreground">New Regime</h4>
              </div>
              <div className="status-warning animate-pulse-slow">No Deductions</div>
            </div>
            <div className="space-y-4">
              <div className="flex justify-between items-center py-2">
                <span className="text-muted-foreground font-medium">Taxable Income:</span>
                <span className="text-lg font-semibold text-foreground" data-testid="text-new-taxable-income">
                  {formatCurrency(calculation.newRegime.taxableIncome)}
                </span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-muted-foreground font-medium">Tax Payable:</span>
                <span className="text-lg font-semibold text-foreground" data-testid="text-new-tax-payable">
                  {formatCurrency(calculation.newRegime.taxPayable)}
                </span>
              </div>
              <div className={`flex justify-between items-center py-3 px-4 rounded-lg font-semibold ${
                calculation.newRegime.isRefund 
                  ? 'bg-success/10 text-success border border-success/20' 
                  : 'bg-destructive/10 text-destructive border border-destructive/20'
              }`}>
                <div className="flex items-center space-x-2">
                  {calculation.newRegime.isRefund ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                  <span>After TDS:</span>
                </div>
                <span className="text-lg" data-testid="text-new-after-tds">
                  {formatCurrency(calculation.newRegime.afterTDS)} {calculation.newRegime.isRefund ? 'Refund' : 'Due'}
                </span>
              </div>
            </div>
          </div>

          {/* Recommendation */}
          <div className="bg-gradient-to-r from-success-light to-success/5 border border-success/20 rounded-xl p-6 shadow-sm" data-testid="recommendation">
            <div className="flex items-center space-x-3 mb-3">
              <div className="bg-success/20 p-2 rounded-lg">
                <CheckCircle className="w-6 h-6 text-success" />
              </div>
              <div>
                <span className="text-lg font-bold text-foreground">
                  Recommended: {calculation.recommendedRegime === 'old' ? 'Old Regime' : 'New Regime'}
                </span>
              <div className="status-success mt-1 animate-glow">Optimal Choice</div>
              </div>
            </div>
            <p className="text-muted-foreground font-medium" data-testid="text-savings">
              You can save <span className="text-success font-bold text-lg">{formatCurrency(calculation.savings)}</span> by choosing the {calculation.recommendedRegime === 'old' ? 'Old' : 'New'} regime.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card-professional hover:shadow-lg transition-all duration-300 animate-stagger-in hover:animate-float" data-testid="card-total-income">
          <div className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">Total Income</p>
                <p className="text-2xl font-bold text-foreground">{formatCurrency(totalIncome)}</p>
              </div>
              <div className="w-14 h-14 bg-primary/10 rounded-xl flex items-center justify-center">
                <DollarSign className="w-7 h-7 text-primary" />
              </div>
            </div>
          </div>
        </div>

        <div className="card-professional hover:shadow-lg transition-all duration-300 animate-stagger-in hover:animate-float" data-testid="card-total-deductions">
          <div className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">Total Deductions</p>
                <p className="text-2xl font-bold text-foreground">{formatCurrency(totalDeductions)}</p>
              </div>
              <div className="w-14 h-14 bg-success/10 rounded-xl flex items-center justify-center">
                <TrendingDown className="w-7 h-7 text-success" />
              </div>
            </div>
          </div>
        </div>

        <div className="card-professional hover:shadow-lg transition-all duration-300 animate-stagger-in hover:animate-float" data-testid="card-tds-paid">
          <div className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">TDS Paid</p>
                <p className="text-2xl font-bold text-foreground">{formatCurrency(extractedData.tdsDeducted)}</p>
              </div>
              <div className="w-14 h-14 bg-warning/10 rounded-xl flex items-center justify-center">
                <Receipt className="w-7 h-7 text-warning" />
              </div>
            </div>
          </div>
        </div>

        <div className="card-professional hover:shadow-lg transition-all duration-300 animate-stagger-in hover:animate-float" data-testid="card-expected-refund">
          <div className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">
                  {calculation.recommendedRegime === 'old' 
                    ? (calculation.oldRegime.isRefund ? 'Expected Refund' : 'Tax Due')
                    : (calculation.newRegime.isRefund ? 'Expected Refund' : 'Tax Due')
                  }
                </p>
                <p className={`text-2xl font-bold ${
                  (calculation.recommendedRegime === 'old' ? calculation.oldRegime.isRefund : calculation.newRegime.isRefund)
                    ? 'text-success' 
                    : 'text-destructive'
                }`}>
                  {formatCurrency(
                    calculation.recommendedRegime === 'old' 
                      ? calculation.oldRegime.afterTDS 
                      : calculation.newRegime.afterTDS
                  )}
                </p>
              </div>
              <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${
                (calculation.recommendedRegime === 'old' ? calculation.oldRegime.isRefund : calculation.newRegime.isRefund)
                  ? 'bg-success/10' 
                  : 'bg-destructive/10'
              }`}>
                <HandCoins className={`w-7 h-7 ${
                  (calculation.recommendedRegime === 'old' ? calculation.oldRegime.isRefund : calculation.newRegime.isRefund)
                    ? 'text-success' 
                    : 'text-destructive'
                }`} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tax-Saving Tips */}
      <div className="card-elevated animate-slide-up">
        <div className="p-8">
          <div className="flex items-center space-x-3 mb-6">
            <div className="bg-success/10 text-success p-2 rounded-lg">
              <HandCoins className="w-6 h-6" />
            </div>
            <h3 className="text-2xl font-semibold text-foreground">Tax-Saving Tips</h3>
          </div>
          <div className="bg-gradient-to-br from-muted/30 to-muted/10 rounded-xl p-6 border border-border">
            <ul className="space-y-4" data-testid="list-tax-tips">
              {taxSavingTips.map((tip, index) => (
                <li key={index} className="flex items-start space-x-4 p-3 rounded-lg bg-background/50 border border-border/50 hover:bg-primary/5 transition-all duration-300 hover:shadow-sm hover:scale-[1.02] animate-stagger-in">
                  <div className="w-6 h-6 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <div className="w-2 h-2 bg-primary rounded-full"></div>
                  </div>
                  <p className="text-sm font-medium text-foreground leading-relaxed">{tip}</p>
                </li>
              ))}
              {taxSavingTips.length === 0 && (
                <li className="flex items-start space-x-4 p-3 rounded-lg bg-success/5 border border-success/20">
                  <div className="w-6 h-6 bg-success/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <CheckCircle className="w-4 h-4 text-success" />
                  </div>
                  <p className="text-sm font-medium text-foreground leading-relaxed">You're already optimizing most tax-saving opportunities!</p>
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
