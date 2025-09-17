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
    <div className="space-professional mobile-scroll-container">
      {/* Professional Tax Regime Comparison - Mobile Optimized */}
      <Card className="card-featured mobile-slide-in mobile-performance-optimized">
        <CardContent className="card-spacing-mobile">
          <div className="flex items-center space-x-3 mb-4 sm:mb-6">
            <div className="bg-primary/10 text-primary p-2 rounded-lg touch-target">
              <BarChart3 className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <h3 className="heading-section">Tax Regime Comparison</h3>
          </div>
          
          {/* Old Regime Card - Mobile Optimized */}
          <div className="mb-4 sm:mb-6 p-4 sm:p-6 rounded-lg sm:rounded-xl bg-gradient-to-br from-success-light to-success/5 border border-success/20 shadow-sm" data-testid="card-old-regime">
            <div className="flex flex-col space-y-2 sm:flex-row sm:items-center sm:justify-between sm:space-y-0 mb-4">
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-success" />
                <h4 className="text-base sm:text-lg font-semibold text-foreground">Old Regime</h4>
              </div>
              <div className="status-success self-start sm:self-auto">With Deductions</div>
            </div>
            <div className="space-y-3 sm:space-y-4">
              <div className="flex justify-between items-center py-2">
                <span className="text-sm sm:text-base text-muted-foreground font-medium">Taxable Income:</span>
                <span className="text-base sm:text-lg font-semibold text-foreground break-all" data-testid="text-old-taxable-income">
                  {formatCurrency(calculation.oldRegime.taxableIncome)}
                </span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-sm sm:text-base text-muted-foreground font-medium">Tax Payable:</span>
                <span className="text-base sm:text-lg font-semibold text-foreground break-all" data-testid="text-old-tax-payable">
                  {formatCurrency(calculation.oldRegime.taxPayable)}
                </span>
              </div>
              <div className={`flex flex-col space-y-2 sm:flex-row sm:justify-between sm:items-center sm:space-y-0 py-3 px-3 sm:px-4 rounded-lg font-semibold ${
                calculation.oldRegime.isRefund 
                  ? 'bg-success/10 text-success border border-success/20' 
                  : 'bg-destructive/10 text-destructive border border-destructive/20'
              }`}>
                <div className="flex items-center space-x-2">
                  {calculation.oldRegime.isRefund ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                  <span className="text-sm sm:text-base">After TDS:</span>
                </div>
                <span className="text-base sm:text-lg break-all" data-testid="text-old-after-tds">
                  {formatCurrency(calculation.oldRegime.afterTDS)} {calculation.oldRegime.isRefund ? 'Refund' : 'Due'}
                </span>
              </div>
            </div>
          </div>

          {/* New Regime Card - Mobile Optimized */}
          <div className="mb-4 sm:mb-6 p-4 sm:p-6 rounded-lg sm:rounded-xl bg-gradient-to-br from-warning-light to-warning/5 border border-warning/20 shadow-sm" data-testid="card-new-regime">
            <div className="flex flex-col space-y-2 sm:flex-row sm:items-center sm:justify-between sm:space-y-0 mb-4">
              <div className="flex items-center space-x-2">
                <Receipt className="w-4 h-4 sm:w-5 sm:h-5 text-warning" />
                <h4 className="text-base sm:text-lg font-semibold text-foreground">New Regime</h4>
              </div>
              <div className="status-warning self-start sm:self-auto">No Deductions</div>
            </div>
            <div className="space-y-3 sm:space-y-4">
              <div className="flex justify-between items-center py-2">
                <span className="text-sm sm:text-base text-muted-foreground font-medium">Taxable Income:</span>
                <span className="text-base sm:text-lg font-semibold text-foreground break-all" data-testid="text-new-taxable-income">
                  {formatCurrency(calculation.newRegime.taxableIncome)}
                </span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-sm sm:text-base text-muted-foreground font-medium">Tax Payable:</span>
                <span className="text-base sm:text-lg font-semibold text-foreground break-all" data-testid="text-new-tax-payable">
                  {formatCurrency(calculation.newRegime.taxPayable)}
                </span>
              </div>
              <div className={`flex flex-col space-y-2 sm:flex-row sm:justify-between sm:items-center sm:space-y-0 py-3 px-3 sm:px-4 rounded-lg font-semibold ${
                calculation.newRegime.isRefund 
                  ? 'bg-success/10 text-success border border-success/20' 
                  : 'bg-destructive/10 text-destructive border border-destructive/20'
              }`}>
                <div className="flex items-center space-x-2">
                  {calculation.newRegime.isRefund ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                  <span className="text-sm sm:text-base">After TDS:</span>
                </div>
                <span className="text-base sm:text-lg break-all" data-testid="text-new-after-tds">
                  {formatCurrency(calculation.newRegime.afterTDS)} {calculation.newRegime.isRefund ? 'Refund' : 'Due'}
                </span>
              </div>
            </div>
          </div>

          {/* Recommendation - Mobile Optimized */}
          <div className="bg-gradient-to-r from-success-light to-success/5 border border-success/20 rounded-lg sm:rounded-xl p-4 sm:p-6 shadow-sm" data-testid="recommendation">
            <div className="flex flex-col space-y-3 sm:flex-row sm:items-center sm:space-x-3 sm:space-y-0 mb-3">
              <div className="bg-success/20 p-2 rounded-lg touch-target self-start">
                <CheckCircle className="w-5 h-5 sm:w-6 sm:h-6 text-success" />
              </div>
              <div className="flex-1">
                <span className="text-base sm:text-lg font-bold text-foreground break-words">
                  Recommended: {calculation.recommendedRegime === 'old' ? 'Old Regime' : 'New Regime'}
                </span>
                <div className="status-success mt-1 self-start sm:self-auto">Optimal Choice</div>
              </div>
            </div>
            <p className="text-sm sm:text-base text-muted-foreground font-medium break-words" data-testid="text-savings">
              You can save <span className="text-success font-bold text-base sm:text-lg">{formatCurrency(calculation.savings)}</span> by choosing the {calculation.recommendedRegime === 'old' ? 'Old' : 'New'} regime.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards - Mobile Optimized */}
      <div className="mobile-card-stack sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-4 lg:gap-6">
        <div className="card-professional mobile-touch-feedback mobile-performance-optimized" data-testid="card-total-income">
          <div className="card-spacing-mobile">
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-sm font-medium text-muted-foreground mb-2">Total Income</p>
                <p className="text-lg sm:text-2xl font-bold text-foreground break-all">{formatCurrency(totalIncome)}</p>
              </div>
              <div className="w-12 h-12 sm:w-14 sm:h-14 bg-primary/10 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0">
                <DollarSign className="w-6 h-6 sm:w-7 sm:h-7 text-primary" />
              </div>
            </div>
          </div>
        </div>

        <div className="card-professional mobile-touch-feedback mobile-performance-optimized" data-testid="card-total-deductions">
          <div className="card-spacing-mobile">
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-sm font-medium text-muted-foreground mb-2">Total Deductions</p>
                <p className="text-lg sm:text-2xl font-bold text-foreground break-all">{formatCurrency(totalDeductions)}</p>
              </div>
              <div className="w-12 h-12 sm:w-14 sm:h-14 bg-success/10 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0">
                <TrendingDown className="w-6 h-6 sm:w-7 sm:h-7 text-success" />
              </div>
            </div>
          </div>
        </div>

        <div className="card-professional mobile-touch-feedback mobile-performance-optimized" data-testid="card-tds-paid">
          <div className="card-spacing-mobile">
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-sm font-medium text-muted-foreground mb-2">TDS Paid</p>
                <p className="text-lg sm:text-2xl font-bold text-foreground break-all">{formatCurrency(extractedData.tdsDeducted)}</p>
              </div>
              <div className="w-12 h-12 sm:w-14 sm:h-14 bg-warning/10 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0">
                <Receipt className="w-6 h-6 sm:w-7 sm:h-7 text-warning" />
              </div>
            </div>
          </div>
        </div>

        <div className="card-professional mobile-touch-feedback mobile-performance-optimized" data-testid="card-expected-refund">
          <div className="card-spacing-mobile">
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-sm font-medium text-muted-foreground mb-2">
                  {calculation.recommendedRegime === 'old' 
                    ? (calculation.oldRegime.isRefund ? 'Expected Refund' : 'Tax Due')
                    : (calculation.newRegime.isRefund ? 'Expected Refund' : 'Tax Due')
                  }
                </p>
                <p className={`text-lg sm:text-2xl font-bold break-all ${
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
              <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0 ${
                (calculation.recommendedRegime === 'old' ? calculation.oldRegime.isRefund : calculation.newRegime.isRefund)
                  ? 'bg-success/10' 
                  : 'bg-destructive/10'
              }`}>
                <HandCoins className={`w-6 h-6 sm:w-7 sm:h-7 ${
                  (calculation.recommendedRegime === 'old' ? calculation.oldRegime.isRefund : calculation.newRegime.isRefund)
                    ? 'text-success' 
                    : 'text-destructive'
                }`} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tax-Saving Tips - Mobile Optimized */}
      <div className="card-elevated mobile-slide-in mobile-performance-optimized">
        <div className="card-spacing-mobile">
          <div className="flex items-center space-x-3 mb-4 sm:mb-6">
            <div className="bg-success/10 text-success p-2 rounded-lg touch-target">
              <HandCoins className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <h3 className="heading-section">Tax-Saving Tips</h3>
          </div>
          <div className="bg-gradient-to-br from-muted/30 to-muted/10 rounded-lg sm:rounded-xl p-4 sm:p-6 border border-border">
            <ul className="space-y-3 sm:space-y-4" data-testid="list-tax-tips">
              {taxSavingTips.map((tip, index) => (
                <li key={index} className="flex items-start space-x-3 sm:space-x-4 p-3 rounded-lg bg-background/50 border border-border/50 mobile-touch-feedback transition-all duration-200">
                  <div className="w-5 h-5 sm:w-6 sm:h-6 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-primary rounded-full"></div>
                  </div>
                  <p className="text-xs sm:text-sm font-medium text-foreground leading-relaxed break-words">{tip}</p>
                </li>
              ))}
              {taxSavingTips.length === 0 && (
                <li className="flex items-start space-x-3 sm:space-x-4 p-3 rounded-lg bg-success/5 border border-success/20">
                  <div className="w-5 h-5 sm:w-6 sm:h-6 bg-success/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <CheckCircle className="w-3 h-3 sm:w-4 sm:h-4 text-success" />
                  </div>
                  <p className="text-xs sm:text-sm font-medium text-foreground leading-relaxed break-words">You're already optimizing most tax-saving opportunities!</p>
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
