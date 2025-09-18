import { useEffect, useRef, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BarChart3, PieChart, TrendingUp, Calculator, Target, DollarSign, CheckCircle, TrendingDown, Receipt, HandCoins, Download } from 'lucide-react';
import Chart, { ChartConfiguration, ChartTypeRegistry } from 'chart.js/auto';
import type { TaxCalculation, ExtractedData, AdditionalInputs } from '@shared/schema';
import { getIntelligentTaxSavingTips } from '@/lib/taxCalculation';
import { generateTaxCalculationPDF } from '@/lib/pdfExport';
import { TaxTips } from '@/components/TaxTips';
import { TaxComparison } from '@/components/TaxComparison';

interface DashboardProps {
  calculation: TaxCalculation;
  extractedData: ExtractedData;
  additionalInputs: AdditionalInputs;
}

export function Dashboard({ calculation, extractedData, additionalInputs }: DashboardProps) {
  const taxComparisonRef = useRef<HTMLCanvasElement>(null);
  const deductionBreakdownRef = useRef<HTMLCanvasElement>(null);
  const taxChartRef = useRef<Chart | null>(null);
  const deductionChartRef = useRef<Chart | null>(null);
  const [chartsLoading, setChartsLoading] = useState(true);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  
  const intelligentTaxTips = getIntelligentTaxSavingTips(extractedData, additionalInputs);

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
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  useEffect(() => {
    setChartsLoading(true);

    // Clean up existing charts
    if (taxChartRef.current) {
      taxChartRef.current.destroy();
    }
    if (deductionChartRef.current) {
      deductionChartRef.current.destroy();
    }

    // Helper function to create gradient
    const createGradient = (ctx: CanvasRenderingContext2D, color1: string, color2: string, vertical = true) => {
      const gradient = vertical 
        ? ctx.createLinearGradient(0, 0, 0, 400)
        : ctx.createLinearGradient(0, 0, 400, 0);
      gradient.addColorStop(0, color1);
      gradient.addColorStop(1, color2);
      return gradient;
    };

    // Professional Tax Comparison Chart
    if (taxComparisonRef.current) {
      const ctx = taxComparisonRef.current.getContext('2d');
      if (ctx) {
        // Determine which regime is better for gradient colors
        const isOldRegimeBetter = calculation.recommendedRegime === 'old';
        const oldTax = calculation.oldRegime.taxPayable;
        const newTax = calculation.newRegime.taxPayable;
        
        // Create professional gradients
        const oldRegimeGradient = createGradient(
          ctx,
          isOldRegimeBetter ? 'rgba(34, 197, 94, 0.8)' : 'rgba(239, 68, 68, 0.8)',
          isOldRegimeBetter ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.2)'
        );
        
        const newRegimeGradient = createGradient(
          ctx,
          !isOldRegimeBetter ? 'rgba(34, 197, 94, 0.8)' : 'rgba(239, 68, 68, 0.8)',
          !isOldRegimeBetter ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.2)'
        );

        taxChartRef.current = new Chart(ctx, {
          type: 'bar',
          data: {
            labels: ['Old Tax Regime', 'New Tax Regime'],
            datasets: [{
              label: 'Tax Payable',
              data: [oldTax, newTax],
              backgroundColor: [oldRegimeGradient, newRegimeGradient],
              borderColor: [
                isOldRegimeBetter ? 'rgba(34, 197, 94, 1)' : 'rgba(239, 68, 68, 1)',
                !isOldRegimeBetter ? 'rgba(34, 197, 94, 1)' : 'rgba(239, 68, 68, 1)'
              ],
              borderWidth: 2,
              borderRadius: 12,
              borderSkipped: false,
              hoverBorderWidth: 3,
              hoverBackgroundColor: [
                isOldRegimeBetter ? 'rgba(34, 197, 94, 0.9)' : 'rgba(239, 68, 68, 0.9)',
                !isOldRegimeBetter ? 'rgba(34, 197, 94, 0.9)' : 'rgba(239, 68, 68, 0.9)'
              ]
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: {
              duration: 1200,
              easing: 'easeOutQuart',
              onComplete: () => setChartsLoading(false)
            },
            interaction: {
              mode: 'index',
              intersect: false,
            },
            plugins: {
              legend: {
                display: false
              },
              tooltip: {
                enabled: true,
                backgroundColor: 'rgba(15, 23, 42, 0.95)',
                titleColor: 'rgba(255, 255, 255, 1)',
                bodyColor: 'rgba(255, 255, 255, 0.9)',
                borderColor: 'rgba(59, 130, 246, 0.5)',
                borderWidth: 1,
                cornerRadius: 12,
                padding: 16,
                titleFont: {
                  size: 14,
                  weight: 600
                },
                bodyFont: {
                  size: 13,
                  weight: 500
                },
                callbacks: {
                  title: function(context) {
                    return context[0].label;
                  },
                  label: function(context) {
                    const value = context.parsed.y;
                    const savings = Math.abs(oldTax - newTax);
                    const percentage = ((savings / Math.max(oldTax, newTax)) * 100).toFixed(1);
                    
                    return [
                      `Tax Amount: ₹${value.toLocaleString()}`,
                      `Potential Savings: ₹${savings.toLocaleString()}`,
                      `Difference: ${percentage}%`
                    ];
                  }
                }
              }
            },
            scales: {
              x: {
                grid: {
                  display: false
                },
                ticks: {
                  color: 'rgba(100, 116, 139, 0.8)',
                  font: {
                    size: 12,
                    weight: 600
                  },
                  padding: 10
                },
                border: {
                  display: false
                }
              },
              y: {
                beginAtZero: true,
                grid: {
                  color: 'rgba(100, 116, 139, 0.1)',
                  lineWidth: 1
                },
                border: {
                  display: false
                },
                ticks: {
                  color: 'rgba(100, 116, 139, 0.8)',
                  font: {
                    size: 11,
                    weight: 500
                  },
                  padding: 8,
                  callback: function(value: any) {
                    return '₹' + (Number(value) / 1000).toFixed(0) + 'K';
                  }
                }
              }
            }
          }
        });
      }
    }

    // Professional Deduction Breakdown Chart
    if (deductionBreakdownRef.current) {
      const ctx = deductionBreakdownRef.current.getContext('2d');
      if (ctx) {
        const deductionData = [
          { label: '80C Investments', value: extractedData.section80CDeductions + additionalInputs.additional80C, icon: '💰' },
          { label: 'Standard Deduction', value: extractedData.standardDeduction, icon: '📋' },
          { label: 'Home Loan Interest', value: additionalInputs.homeLoanInterest, icon: '🏠' },
          { label: 'Employee NPS', value: additionalInputs.employeeNpsContributions, icon: '👤' },
          { label: 'Employer NPS', value: additionalInputs.employerNpsContributions, icon: '🏢' },
          { label: 'Medical Insurance', value: additionalInputs.medicalInsurance, icon: '🏥' },
          { label: 'Other Deductions', value: additionalInputs.section80D + additionalInputs.section80G, icon: '📊' }
        ].filter(item => item.value > 0);

        if (deductionData.length > 0) {
          // Professional gradient colors for segments
          const professionalColors = [
            { bg: 'rgba(59, 130, 246, 0.8)', border: 'rgba(59, 130, 246, 1)' },
            { bg: 'rgba(34, 197, 94, 0.8)', border: 'rgba(34, 197, 94, 1)' },
            { bg: 'rgba(251, 191, 36, 0.8)', border: 'rgba(251, 191, 36, 1)' },
            { bg: 'rgba(168, 85, 247, 0.8)', border: 'rgba(168, 85, 247, 1)' },
            { bg: 'rgba(239, 68, 68, 0.8)', border: 'rgba(239, 68, 68, 1)' },
            { bg: 'rgba(14, 165, 233, 0.8)', border: 'rgba(14, 165, 233, 1)' },
            { bg: 'rgba(99, 102, 241, 0.8)', border: 'rgba(99, 102, 241, 1)' }
          ].slice(0, deductionData.length);

          deductionChartRef.current = new Chart(ctx, {
            type: 'doughnut',
            data: {
              labels: deductionData.map(item => item.label),
              datasets: [{
                data: deductionData.map(item => item.value),
                backgroundColor: professionalColors.map(color => color.bg),
                borderColor: professionalColors.map(color => color.border),
                borderWidth: 2,
                hoverBorderWidth: 4,
                hoverOffset: 8,
                spacing: 2
              }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              cutout: '65%',
              animation: {
                animateRotate: true,
                animateScale: true,
                duration: 1400,
                easing: 'easeOutQuart'
              },
              interaction: {
                mode: 'point',
                intersect: true,
              },
              plugins: {
                legend: {
                  position: 'bottom',
                  align: 'center',
                  labels: {
                    usePointStyle: true,
                    pointStyle: 'circle',
                    padding: 20,
                    font: {
                      size: 12,
                      weight: 600
                    },
                    color: 'rgba(71, 85, 105, 0.9)',
                    generateLabels: function(chart) {
                      const data = chart.data;
                      if (data.labels!.length && data.datasets.length) {
                        return (data.labels as string[]).map((label, i) => {
                          const dataset = data.datasets[0];
                          const value = dataset.data[i] as number;
                          const percentage = ((value / dataset.data.reduce((a: number, b: any) => a + (b as number), 0)) * 100).toFixed(1);
                          
                          return {
                            text: `${label} (${percentage}%)`,
                            fillStyle: (dataset.backgroundColor as string[])[i],
                            strokeStyle: (dataset.borderColor as string[])[i],
                            lineWidth: 2,
                            index: i
                          };
                        });
                      }
                      return [];
                    }
                  }
                },
                tooltip: {
                  enabled: true,
                  backgroundColor: 'rgba(15, 23, 42, 0.95)',
                  titleColor: 'rgba(255, 255, 255, 1)',
                  bodyColor: 'rgba(255, 255, 255, 0.9)',
                  borderColor: 'rgba(59, 130, 246, 0.5)',
                  borderWidth: 1,
                  cornerRadius: 12,
                  padding: 16,
                  titleFont: {
                    size: 14,
                    weight: 600
                  },
                  bodyFont: {
                    size: 13,
                    weight: 500
                  },
                  callbacks: {
                    title: function(context) {
                      return deductionData[context[0].dataIndex].icon + ' ' + context[0].label;
                    },
                    label: function(context) {
                      const value = context.parsed;
                      const total = context.dataset.data.reduce((a: number, b: any) => a + (b as number), 0);
                      const percentage = ((value / total) * 100).toFixed(1);
                      
                      return [
                        `Amount: ₹${value.toLocaleString()}`,
                        `Percentage: ${percentage}%`,
                        `Tax Savings: ₹${(value * 0.3).toLocaleString()}`
                      ];
                    }
                  }
                }
              }
            }
          });
        }
      }
    }

    // Cleanup function
    return () => {
      if (taxChartRef.current) {
        taxChartRef.current.destroy();
      }
      if (deductionChartRef.current) {
        deductionChartRef.current.destroy();
      }
    };
  }, [calculation, extractedData, additionalInputs]);

  const formatCurrency = (amount: number) => {
    return `₹${Math.abs(amount).toLocaleString()}`;
  };

  const totalSavings = Math.abs(calculation.savings);
  const isOldRegimeBetter = calculation.recommendedRegime === 'old';

  return (
    <div className="space-professional mobile-scroll-container w-full max-w-7xl mx-auto">
      {/* Dashboard Header - Mobile Optimized */}
      <div className="card-professional mobile-slide-in mobile-performance-optimized">
        <div className="card-spacing-mobile">
          <div className="flex flex-col space-y-4 sm:flex-row sm:items-center sm:justify-between sm:space-y-0 mb-4 sm:mb-6">
            <div className="flex items-center space-x-3">
              <div className="bg-primary/10 text-primary p-2 sm:p-3 rounded-lg sm:rounded-xl touch-target">
                <BarChart3 className="w-6 h-6 sm:w-8 sm:h-8" />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="heading-hero">Tax Analysis Dashboard</h2>
                <p className="text-muted-foreground font-medium text-sm sm:text-base">Comprehensive overview of your tax optimization</p>
              </div>
            </div>
            <div className={`status-badge self-start sm:self-auto ${isOldRegimeBetter ? 'status-success' : 'status-warning'}`}>
              <span className="hidden sm:inline">{formatCurrency(totalSavings)} Potential Savings</span>
              <span className="sm:hidden">Save {formatCurrency(totalSavings)}</span>
            </div>
          </div>

          {/* Key Metrics Grid - Mobile Optimized */}
          <div className="mobile-card-stack sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-4 lg:gap-6">
            <div className="bg-gradient-to-br from-success/10 to-success/5 border border-success/20 rounded-lg sm:rounded-xl p-4 sm:p-6 mobile-touch-feedback">
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-muted-foreground">Recommended Regime</p>
                  <p className="text-lg sm:text-2xl font-bold text-foreground capitalize break-words">{calculation.recommendedRegime}</p>
                </div>
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-success/20 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0">
                  <TrendingUp className="w-5 h-5 sm:w-6 sm:h-6 text-success" />
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20 rounded-lg sm:rounded-xl p-4 sm:p-6 mobile-touch-feedback">
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-muted-foreground">Tax Payable (Optimal)</p>
                  <p className="text-lg sm:text-2xl font-bold text-foreground break-all">
                    {formatCurrency(isOldRegimeBetter ? calculation.oldRegime.taxPayable : calculation.newRegime.taxPayable)}
                  </p>
                </div>
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-primary/20 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0">
                  <Calculator className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
                </div>
              </div>
            </div>

            <div className={`bg-gradient-to-br ${(isOldRegimeBetter ? calculation.oldRegime.isRefund : calculation.newRegime.isRefund) 
              ? 'from-success/10 to-success/5 border-success/20' 
              : 'from-destructive/10 to-destructive/5 border-destructive/20'} border rounded-lg sm:rounded-xl p-4 sm:p-6 mobile-touch-feedback`}>
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-muted-foreground">
                    {(isOldRegimeBetter ? calculation.oldRegime.isRefund : calculation.newRegime.isRefund) ? 'Expected Refund' : 'Tax Due'}
                  </p>
                  <p className={`text-lg sm:text-2xl font-bold break-all ${(isOldRegimeBetter ? calculation.oldRegime.isRefund : calculation.newRegime.isRefund) 
                    ? 'text-success' : 'text-destructive'}`}>
                    {formatCurrency(isOldRegimeBetter ? calculation.oldRegime.afterTDS : calculation.newRegime.afterTDS)}
                  </p>
                </div>
                <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0 ${(isOldRegimeBetter ? calculation.oldRegime.isRefund : calculation.newRegime.isRefund) 
                  ? 'bg-success/20' : 'bg-destructive/20'}`}>
                  <TrendingUp className={`w-5 h-5 sm:w-6 sm:h-6 ${(isOldRegimeBetter ? calculation.oldRegime.isRefund : calculation.newRegime.isRefund) 
                    ? 'text-success' : 'text-destructive'}`} />
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-warning/10 to-warning/5 border border-warning/20 rounded-lg sm:rounded-xl p-4 sm:p-6 mobile-touch-feedback">
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-muted-foreground">Optimization Level</p>
                  <p className="text-lg sm:text-2xl font-bold text-foreground">
                    {totalSavings > 50000 ? 'Excellent' : totalSavings > 20000 ? 'Good' : 'Fair'}
                  </p>
                </div>
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-warning/20 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0">
                  <BarChart3 className="w-5 h-5 sm:w-6 sm:h-6 text-warning" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Tax Regime Comparison - Center Aligned */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 dark:from-slate-900 dark:via-blue-900 dark:to-purple-900 p-6 shadow-2xl border border-white/20 tax-result-animate-in mb-6">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/10 via-purple-600/10 to-indigo-600/10"></div>
        <div className="relative">
          <div className="text-center mb-4">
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
          <div className="grid md:grid-cols-2 gap-6 mb-4 regime-comparison-slide max-w-6xl mx-auto">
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

          {/* Modern Recommendation Banner */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 p-4 text-white shadow-2xl" data-testid="recommendation-banner">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-600/90 via-purple-600/90 to-indigo-600/90"></div>
            <div className="relative max-w-4xl mx-auto">
              <div className="text-center mb-3">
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
                  <div className="text-4xl font-bold text-white tax-savings-highlight">
                    {formatCurrency(calculation.savings)}
                  </div>
                  <div className="text-blue-100">
                    potential savings by choosing the {calculation.recommendedRegime === 'old' ? 'Old' : 'New'} regime
                  </div>
                </div>
                
                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row items-center space-y-3 sm:space-y-0 sm:space-x-4">
                  <TaxComparison
                    currentExtractedData={extractedData}
                    currentAdditionalInputs={additionalInputs}
                    currentTaxCalculation={calculation}
                  />
                  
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
          </div>
        </div>
      </div>

      {/* Charts Section - Mobile Optimized Layout */}
      <div className="mobile-card-stack xl:grid xl:grid-cols-2 xl:gap-8">
        {/* Tax Comparison Chart - Mobile Optimized */}
        <div className="chart-container-elevated mobile-slide-in mobile-chart-container mobile-performance-optimized">
          <div className="chart-header-professional">
            <div className="chart-title-container">
              <div className="chart-icon-container touch-target">
                <BarChart3 className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="heading-subsection">Tax Regime Comparison</h3>
                <p className="chart-subtitle">Old vs New Regime Analysis</p>
              </div>
            </div>
            <div className="flex items-center space-x-2 flex-shrink-0">
              <div className="w-2 h-2 sm:w-3 sm:h-3 rounded-full bg-success" data-testid="status-indicator-tax"></div>
              <span className="text-xs sm:text-sm font-medium text-muted-foreground">Live</span>
            </div>
          </div>
          
          <div className="chart-inner-container">
            <div className="relative h-64 sm:h-80 p-3 sm:p-6">
              {chartsLoading && (
                <div className="chart-loading-container" data-testid="chart-loading-tax">
                  <div className="chart-loading-spinner"></div>
                </div>
              )}
              <canvas 
                ref={taxComparisonRef} 
                data-testid="chart-tax-comparison"
                className="transition-opacity duration-500"
              ></canvas>
            </div>
            
            {/* Professional Chart Footer - Mobile Optimized */}
            <div className="px-3 sm:px-6 pb-3 sm:pb-4">
              <div className="flex flex-col space-y-1 sm:flex-row sm:items-center sm:justify-between sm:space-y-0 text-xs text-muted-foreground">
                <span>Tax amounts in INR</span>
                <span className="hidden sm:inline">Hover for details</span>
                <span className="sm:hidden">Tap for details</span>
              </div>
            </div>
          </div>
        </div>

        {/* Deduction Breakdown Chart - Mobile Optimized */}
        <div className="chart-container-featured mobile-slide-in mobile-chart-container mobile-performance-optimized">
          <div className="chart-header-professional">
            <div className="chart-title-container">
              <div className="chart-icon-container bg-success/10 border-success/20 touch-target">
                <PieChart className="w-5 h-5 sm:w-6 sm:h-6 text-success" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="heading-subsection">Tax Deductions Portfolio</h3>
                <p className="chart-subtitle">Comprehensive Deduction Analysis</p>
              </div>
            </div>
            <div className="flex flex-col items-end flex-shrink-0">
              <div className="flex items-center space-x-2">
                <Target className="w-3 h-3 sm:w-4 sm:h-4 text-success" />
                <span className="text-xs sm:text-sm font-semibold text-success">Optimized</span>
              </div>
              <span className="text-xs text-muted-foreground mt-1 text-right">
                {extractedData.section80CDeductions + additionalInputs.additional80C > 0 ? 'Active Savings' : 'Ready to Optimize'}
              </span>
            </div>
          </div>
          
          <div className="chart-inner-container">
            <div className="relative h-64 sm:h-80 p-3 sm:p-6">
              {chartsLoading && (
                <div className="chart-loading-container" data-testid="chart-loading-deduction">
                  <div className="chart-loading-spinner"></div>
                </div>
              )}
              <canvas 
                ref={deductionBreakdownRef} 
                data-testid="chart-deduction-breakdown"
                className="transition-opacity duration-500"
              ></canvas>
            </div>
            
            {/* Professional Chart Footer - Mobile Optimized */}
            <div className="px-3 sm:px-6 pb-3 sm:pb-4">
              <div className="flex flex-col space-y-2 sm:flex-row sm:items-center sm:justify-between sm:space-y-0 text-xs text-muted-foreground">
                <span className="break-words">Total deductions: ₹{(extractedData.section80CDeductions + additionalInputs.additional80C + extractedData.standardDeduction + additionalInputs.homeLoanInterest + additionalInputs.employeeNpsContributions + additionalInputs.employerNpsContributions + additionalInputs.medicalInsurance + additionalInputs.section80D + additionalInputs.section80G).toLocaleString()}</span>
                <span className="hidden sm:inline">Click segments for details</span>
                <span className="sm:hidden">Tap segments for details</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Additional Professional Insights Section - Mobile Optimized */}
      <div className="mobile-card-stack md:grid md:grid-cols-3 md:gap-6">
        <div className="chart-container-professional mobile-slide-in mobile-touch-feedback mobile-performance-optimized">
          <div className="flex items-center space-x-3 mb-4">
            <div className="chart-icon-container bg-warning/10 border-warning/20 touch-target">
              <DollarSign className="w-4 h-4 sm:w-5 sm:h-5 text-warning" />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-base sm:text-lg font-semibold text-foreground">Savings Potential</h4>
              <p className="text-xs sm:text-sm text-muted-foreground">Tax optimization opportunity</p>
            </div>
          </div>
          <div className="text-center py-4">
            <p className="text-2xl sm:text-3xl font-bold text-warning break-all">{formatCurrency(totalSavings)}</p>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">Maximum savings possible</p>
          </div>
        </div>

        <div className="chart-container-professional mobile-slide-in mobile-touch-feedback mobile-performance-optimized">
          <div className="flex items-center space-x-3 mb-4">
            <div className="chart-icon-container bg-primary/10 border-primary/20 touch-target">
              <Calculator className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-base sm:text-lg font-semibold text-foreground">Effective Rate</h4>
              <p className="text-xs sm:text-sm text-muted-foreground">Optimal tax rate</p>
            </div>
          </div>
          <div className="text-center py-4">
            <p className="text-2xl sm:text-3xl font-bold text-primary">
              {(((isOldRegimeBetter ? calculation.oldRegime.taxPayable : calculation.newRegime.taxPayable) / (extractedData.grossSalary * 12)) * 100).toFixed(1)}%
            </p>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">Of total income</p>
          </div>
        </div>

        <div className="chart-container-professional mobile-slide-in mobile-touch-feedback mobile-performance-optimized">
          <div className="flex items-center space-x-3 mb-4">
            <div className={`chart-icon-container touch-target ${(isOldRegimeBetter ? calculation.oldRegime.isRefund : calculation.newRegime.isRefund) 
              ? 'bg-success/10 border-success/20' 
              : 'bg-destructive/10 border-destructive/20'}`}>
              <TrendingUp className={`w-4 h-4 sm:w-5 sm:h-5 ${(isOldRegimeBetter ? calculation.oldRegime.isRefund : calculation.newRegime.isRefund) 
                ? 'text-success' : 'text-destructive'}`} />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-base sm:text-lg font-semibold text-foreground">Net Position</h4>
              <p className="text-xs sm:text-sm text-muted-foreground">After TDS adjustment</p>
            </div>
          </div>
          <div className="text-center py-4">
            <p className={`text-2xl sm:text-3xl font-bold break-all ${(isOldRegimeBetter ? calculation.oldRegime.isRefund : calculation.newRegime.isRefund) 
              ? 'text-success' : 'text-destructive'}`}>
              {formatCurrency(isOldRegimeBetter ? calculation.oldRegime.afterTDS : calculation.newRegime.afterTDS)}
            </p>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              {(isOldRegimeBetter ? calculation.oldRegime.isRefund : calculation.newRegime.isRefund) ? 'Expected refund' : 'Amount due'}
            </p>
          </div>
        </div>
      </div>

      {/* Enhanced Tax Optimization Tips */}
      <div className="mt-6">
        <TaxTips tips={intelligentTaxTips} />
      </div>
    </div>
  );
}
