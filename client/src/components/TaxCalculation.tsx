import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, TrendingUp, TrendingDown, DollarSign, Receipt, HandCoins } from 'lucide-react';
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
    <div className="space-y-6">
      {/* Tax Regime Comparison */}
      <Card>
        <CardContent className="pt-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Tax Regime Comparison</h3>
          
          {/* Old Regime */}
          <div className="mb-4 p-4 rounded-lg border border-border" data-testid="card-old-regime">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-semibold text-foreground">Old Regime</h4>
              <span className="text-sm text-muted-foreground">With Deductions</span>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Taxable Income:</span>
                <span className="font-medium" data-testid="text-old-taxable-income">
                  {formatCurrency(calculation.oldRegime.taxableIncome)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Tax Payable:</span>
                <span className="font-medium" data-testid="text-old-tax-payable">
                  {formatCurrency(calculation.oldRegime.taxPayable)}
                </span>
              </div>
              <div className={`flex justify-between ${calculation.oldRegime.isRefund ? 'text-green-600' : 'text-red-600'}`}>
                <span>After TDS:</span>
                <span className="font-medium" data-testid="text-old-after-tds">
                  {formatCurrency(calculation.oldRegime.afterTDS)} {calculation.oldRegime.isRefund ? 'Refund' : 'Due'}
                </span>
              </div>
            </div>
          </div>

          {/* New Regime */}
          <div className="mb-4 p-4 rounded-lg border border-border" data-testid="card-new-regime">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-semibold text-foreground">New Regime</h4>
              <span className="text-sm text-muted-foreground">No Deductions</span>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Taxable Income:</span>
                <span className="font-medium" data-testid="text-new-taxable-income">
                  {formatCurrency(calculation.newRegime.taxableIncome)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Tax Payable:</span>
                <span className="font-medium" data-testid="text-new-tax-payable">
                  {formatCurrency(calculation.newRegime.taxPayable)}
                </span>
              </div>
              <div className={`flex justify-between ${calculation.newRegime.isRefund ? 'text-green-600' : 'text-red-600'}`}>
                <span>After TDS:</span>
                <span className="font-medium" data-testid="text-new-after-tds">
                  {formatCurrency(calculation.newRegime.afterTDS)} {calculation.newRegime.isRefund ? 'Refund' : 'Due'}
                </span>
              </div>
            </div>
          </div>

          {/* Recommendation */}
          <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg p-4" data-testid="recommendation">
            <div className="flex items-center space-x-2 mb-2">
              <CheckCircle className="w-5 h-5 text-green-600" />
              <span className="font-semibold text-green-800 dark:text-green-200">
                Recommended: {calculation.recommendedRegime === 'old' ? 'Old Regime' : 'New Regime'}
              </span>
            </div>
            <p className="text-sm text-green-700 dark:text-green-300" data-testid="text-savings">
              You can save {formatCurrency(calculation.savings)} by choosing the {calculation.recommendedRegime === 'old' ? 'Old' : 'New'} regime.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="hover:shadow-lg transition-shadow" data-testid="card-total-income">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Income</p>
                <p className="text-2xl font-bold text-foreground">{formatCurrency(totalIncome)}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow" data-testid="card-total-deductions">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Deductions</p>
                <p className="text-2xl font-bold text-foreground">{formatCurrency(totalDeductions)}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center">
                <TrendingDown className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow" data-testid="card-tds-paid">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">TDS Paid</p>
                <p className="text-2xl font-bold text-foreground">{formatCurrency(extractedData.tdsDeducted)}</p>
              </div>
              <div className="w-12 h-12 bg-yellow-100 dark:bg-yellow-900 rounded-lg flex items-center justify-center">
                <Receipt className="w-6 h-6 text-yellow-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow" data-testid="card-expected-refund">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">
                  {calculation.recommendedRegime === 'old' 
                    ? (calculation.oldRegime.isRefund ? 'Expected Refund' : 'Tax Due')
                    : (calculation.newRegime.isRefund ? 'Expected Refund' : 'Tax Due')
                  }
                </p>
                <p className={`text-2xl font-bold ${
                  (calculation.recommendedRegime === 'old' ? calculation.oldRegime.isRefund : calculation.newRegime.isRefund)
                    ? 'text-green-600' 
                    : 'text-red-600'
                }`}>
                  {formatCurrency(
                    calculation.recommendedRegime === 'old' 
                      ? calculation.oldRegime.afterTDS 
                      : calculation.newRegime.afterTDS
                  )}
                </p>
              </div>
              <div className="w-12 h-12 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center">
                <HandCoins className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tax-Saving Tips */}
      <Card>
        <CardContent className="pt-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Tax-Saving Tips</h3>
          <ul className="space-y-3" data-testid="list-tax-tips">
            {taxSavingTips.map((tip, index) => (
              <li key={index} className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-primary rounded-full mt-2 flex-shrink-0"></div>
                <p className="text-sm text-muted-foreground">{tip}</p>
              </li>
            ))}
            {taxSavingTips.length === 0 && (
              <li className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-primary rounded-full mt-2 flex-shrink-0"></div>
                <p className="text-sm text-muted-foreground">You're already optimizing most tax-saving opportunities!</p>
              </li>
            )}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
