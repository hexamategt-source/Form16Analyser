import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CheckCircle, TrendingUp, TrendingDown, DollarSign, Receipt, HandCoins, BarChart3, Download } from 'lucide-react';
import type { TaxCalculation, ExtractedData, AdditionalInputs } from '@shared/schema';
import { getTaxSavingTips } from '@/lib/taxCalculation';
import { generateTaxCalculationPDF } from '@/lib/pdfExport';
import { useState } from 'react';

interface TaxCalculationProps {
  calculation: TaxCalculation;
  extractedData: ExtractedData;
  additionalInputs: AdditionalInputs;
}

export function TaxCalculation({ calculation, extractedData, additionalInputs }: TaxCalculationProps) {
  const taxSavingTips = getTaxSavingTips(extractedData, additionalInputs);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  const handleExportPDF = async () => {
    try {
      setIsGeneratingPDF(true);
      await generateTaxCalculationPDF({
        calculation,
        extractedData,
        additionalInputs
      });
    } catch (error) {
      console.error('Failed to generate PDF:', error);
      // Could add a toast notification here
    } finally {
      setIsGeneratingPDF(false);
    }
  };
  
  const formatCurrency = (amount: number) => {
    return `₹${Math.abs(amount).toLocaleString()}`;
  };

  const totalIncome = extractedData.grossSalary + extractedData.otherIncome;
  const totalDeductions = extractedData.section80CDeductions + additionalInputs.additional80C + 
    additionalInputs.homeLoanInterest + additionalInputs.employeeNpsContributions + additionalInputs.employerNpsContributions + 
    additionalInputs.medicalInsurance + additionalInputs.section80D + additionalInputs.section80G;

  return (
    <div className="space-professional mobile-scroll-container w-full max-w-7xl mx-auto px-4">
      {/* Stunning Visual Tax Comparison */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 dark:from-slate-900 dark:via-blue-900 dark:to-purple-900 p-8 shadow-2xl border border-white/20">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/10 via-purple-600/10 to-indigo-600/10"></div>
        <div className="relative">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full mb-4 shadow-lg">
              <BarChart3 className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2">
              Tax Regime Analysis
            </h2>
            <p className="text-gray-600 dark:text-gray-300 text-lg">
              Smart comparison to maximize your savings
            </p>
          </div>
          
          {/* Visual Regime Comparison Cards */}
          <div className="grid md:grid-cols-2 gap-8 mb-8">
            {/* Old Regime - Stunning Card */}
            <div className="relative group" data-testid="card-old-regime">
              <div className="absolute inset-0 bg-gradient-to-r from-emerald-600 to-green-600 rounded-2xl opacity-75 group-hover:opacity-100 transition-opacity shadow-2xl"></div>
              <div className="relative bg-white dark:bg-gray-900 rounded-2xl p-8 shadow-xl border border-gray-200 dark:border-gray-700 transition-transform group-hover:scale-105">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-gradient-to-r from-emerald-500 to-green-500 rounded-full flex items-center justify-center shadow-lg">
                      <CheckCircle className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 dark:text-white">Old Regime</h3>
                      <p className="text-sm text-emerald-600 font-medium">With Deductions</p>
                    </div>
                  </div>
                  <div className="px-3 py-1 bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300 rounded-full text-sm font-medium">
                    Traditional
                  </div>
                </div>
                
                <div className="space-y-6">
                  <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 text-center">
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Taxable Income</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white" data-testid="text-old-taxable-income">
                      {formatCurrency(calculation.oldRegime.taxableIncome)}
                    </p>
                  </div>
                  
                  <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 text-center">
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Tax Payable</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white" data-testid="text-old-tax-payable">
                      {formatCurrency(calculation.oldRegime.taxPayable)}
                    </p>
                  </div>
                  
                  <div className={`rounded-xl p-4 ${
                    calculation.oldRegime.isRefund 
                      ? 'bg-gradient-to-r from-emerald-50 to-green-50 dark:from-emerald-900/20 dark:to-green-900/20 border border-emerald-200 dark:border-emerald-700' 
                      : 'bg-gradient-to-r from-red-50 to-rose-50 dark:from-red-900/20 dark:to-rose-900/20 border border-red-200 dark:border-red-700'
                  }`}>
                    <div className="text-center">
                      <div className="flex items-center justify-center space-x-2 mb-2">
                        {calculation.oldRegime.isRefund ? 
                          <TrendingUp className="w-5 h-5 text-emerald-600" /> : 
                          <TrendingDown className="w-5 h-5 text-red-600" />
                        }
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Net Position</span>
                      </div>
                      <div className="text-center">
                        <p className={`text-xl font-bold ${
                          calculation.oldRegime.isRefund ? 'text-emerald-600' : 'text-red-600'
                        }`} data-testid="text-old-after-tds">
                          {formatCurrency(calculation.oldRegime.afterTDS)}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {calculation.oldRegime.isRefund ? 'Refund Expected' : 'Tax Due'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* New Regime - Stunning Card */}
            <div className="relative group" data-testid="card-new-regime">
              <div className="absolute inset-0 bg-gradient-to-r from-amber-600 to-orange-600 rounded-2xl opacity-75 group-hover:opacity-100 transition-opacity shadow-2xl"></div>
              <div className="relative bg-white dark:bg-gray-900 rounded-2xl p-8 shadow-xl border border-gray-200 dark:border-gray-700 transition-transform group-hover:scale-105">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-gradient-to-r from-amber-500 to-orange-500 rounded-full flex items-center justify-center shadow-lg">
                      <Receipt className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 dark:text-white">New Regime</h3>
                      <p className="text-sm text-amber-600 font-medium">No Deductions</p>
                    </div>
                  </div>
                  <div className="px-3 py-1 bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-300 rounded-full text-sm font-medium">
                    Simplified
                  </div>
                </div>
                
                <div className="space-y-6">
                  <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 text-center">
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Taxable Income</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white" data-testid="text-new-taxable-income">
                      {formatCurrency(calculation.newRegime.taxableIncome)}
                    </p>
                  </div>
                  
                  <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 text-center">
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Tax Payable</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white" data-testid="text-new-tax-payable">
                      {formatCurrency(calculation.newRegime.taxPayable)}
                    </p>
                  </div>
                  
                  <div className={`rounded-xl p-4 ${
                    calculation.newRegime.isRefund 
                      ? 'bg-gradient-to-r from-emerald-50 to-green-50 dark:from-emerald-900/20 dark:to-green-900/20 border border-emerald-200 dark:border-emerald-700' 
                      : 'bg-gradient-to-r from-red-50 to-rose-50 dark:from-red-900/20 dark:to-rose-900/20 border border-red-200 dark:border-red-700'
                  }`}>
                    <div className="text-center">
                      <div className="flex items-center justify-center space-x-2 mb-2">
                        {calculation.newRegime.isRefund ? 
                          <TrendingUp className="w-5 h-5 text-emerald-600" /> : 
                          <TrendingDown className="w-5 h-5 text-red-600" />
                        }
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Net Position</span>
                      </div>
                      <div className="text-center">
                        <p className={`text-xl font-bold ${
                          calculation.newRegime.isRefund ? 'text-emerald-600' : 'text-red-600'
                        }`} data-testid="text-new-after-tds">
                          {formatCurrency(calculation.newRegime.afterTDS)}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {calculation.newRegime.isRefund ? 'Refund Expected' : 'Tax Due'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Modern Recommendation Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 p-8 text-white shadow-2xl mb-8" data-testid="recommendation-banner">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/90 via-purple-600/90 to-indigo-600/90"></div>
        <div className="relative">
          <div className="text-center mb-6">
            <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm mx-auto mb-4">
              <CheckCircle className="w-7 h-7 text-white" />
            </div>
            <h3 className="text-2xl font-bold text-white mb-2">
              Recommended: {calculation.recommendedRegime === 'old' ? 'Old Regime' : 'New Regime'}
            </h3>
            <p className="text-blue-100 mb-3">Optimal choice for maximum savings</p>
            <div className="inline-block px-4 py-2 bg-white/20 rounded-full backdrop-blur-sm">
              <span className="text-white font-medium">Best Option</span>
            </div>
          </div>
          <div className="flex flex-col items-center space-y-4">
            <div className="flex items-center justify-center space-x-3">
              <div className="text-4xl font-bold text-white">
                {formatCurrency(calculation.savings)}
              </div>
              <div className="text-blue-100">
                potential savings by choosing the {calculation.recommendedRegime === 'old' ? 'Old' : 'New'} regime
              </div>
            </div>
            
            {/* Export PDF Button */}
            <Button
              onClick={handleExportPDF}
              disabled={isGeneratingPDF}
              className="bg-white/20 hover:bg-white/30 text-white border-white/30 px-6 py-2 rounded-lg transition-all duration-300 hover:scale-105 backdrop-blur-sm"
              data-testid="button-export-pdf"
            >
              {isGeneratingPDF ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                  Generating PDF...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 mr-2" />
                  Export PDF Report
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Summary Cards - Mobile Optimized and Centered */}
      <div className="w-full max-w-6xl mx-auto">
        <div className="mobile-card-stack sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-4 lg:gap-6">
        <div className="card-professional mobile-touch-feedback mobile-performance-optimized" data-testid="card-total-income">
          <div className="flex flex-col items-center text-center p-4 sm:p-6 space-y-2">
            <div className="w-12 h-12 sm:w-14 sm:h-14 bg-primary/10 rounded-lg sm:rounded-xl flex items-center justify-center">
              <DollarSign className="w-6 h-6 sm:w-7 sm:h-7 text-primary" />
            </div>
            <p className="text-xs sm:text-sm font-medium text-muted-foreground">Total Income</p>
            <p className="text-lg sm:text-2xl font-bold text-foreground">{formatCurrency(totalIncome)}</p>
          </div>
        </div>

        <div className="card-professional mobile-touch-feedback mobile-performance-optimized" data-testid="card-total-deductions">
          <div className="flex flex-col items-center text-center p-4 sm:p-6 space-y-2">
            <div className="w-12 h-12 sm:w-14 sm:h-14 bg-success/10 rounded-lg sm:rounded-xl flex items-center justify-center">
              <TrendingDown className="w-6 h-6 sm:w-7 sm:h-7 text-success" />
            </div>
            <p className="text-xs sm:text-sm font-medium text-muted-foreground">Total Deductions</p>
            <p className="text-lg sm:text-2xl font-bold text-foreground">{formatCurrency(totalDeductions)}</p>
          </div>
        </div>

        <div className="card-professional mobile-touch-feedback mobile-performance-optimized" data-testid="card-tds-paid">
          <div className="flex flex-col items-center text-center p-4 sm:p-6 space-y-2">
            <div className="w-12 h-12 sm:w-14 sm:h-14 bg-warning/10 rounded-lg sm:rounded-xl flex items-center justify-center">
              <Receipt className="w-6 h-6 sm:w-7 sm:h-7 text-warning" />
            </div>
            <p className="text-xs sm:text-sm font-medium text-muted-foreground">TDS Paid</p>
            <p className="text-lg sm:text-2xl font-bold text-foreground">{formatCurrency(extractedData.tdsDeducted)}</p>
          </div>
        </div>

        <div className="card-professional mobile-touch-feedback mobile-performance-optimized" data-testid="card-expected-refund">
          <div className="flex flex-col items-center text-center p-4 sm:p-6 space-y-2">
            <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-lg sm:rounded-xl flex items-center justify-center ${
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
            <p className="text-xs sm:text-sm font-medium text-muted-foreground">
              {calculation.recommendedRegime === 'old' 
                ? (calculation.oldRegime.isRefund ? 'Expected Refund' : 'Tax Due')
                : (calculation.newRegime.isRefund ? 'Expected Refund' : 'Tax Due')
              }
            </p>
            <p className={`text-lg sm:text-2xl font-bold ${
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
    </div>
  );
}
