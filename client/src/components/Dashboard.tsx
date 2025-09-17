import { useEffect, useRef, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { BarChart3, PieChart, TrendingUp, Calculator, Target, DollarSign } from 'lucide-react';
import Chart, { ChartConfiguration, ChartTypeRegistry } from 'chart.js/auto';
import type { TaxCalculation, ExtractedData, AdditionalInputs } from '@shared/schema';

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
    <div className="space-professional">
      {/* Dashboard Header */}
      <div className="card-professional animate-slide-up">
        <div className="p-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="bg-primary/10 text-primary p-3 rounded-xl">
                <BarChart3 className="w-8 h-8" />
              </div>
              <div>
                <h2 className="text-3xl font-bold text-foreground">Tax Analysis Dashboard</h2>
                <p className="text-muted-foreground font-medium">Comprehensive overview of your tax optimization</p>
              </div>
            </div>
            <div className={`status-badge ${isOldRegimeBetter ? 'status-success' : 'status-warning'}`}>
              {formatCurrency(totalSavings)} Potential Savings
            </div>
          </div>

          {/* Key Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-gradient-to-br from-success/10 to-success/5 border border-success/20 rounded-xl p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Recommended Regime</p>
                  <p className="text-2xl font-bold text-foreground capitalize">{calculation.recommendedRegime}</p>
                </div>
                <div className="w-12 h-12 bg-success/20 rounded-xl flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-success" />
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20 rounded-xl p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Tax Payable (Optimal)</p>
                  <p className="text-2xl font-bold text-foreground">
                    {formatCurrency(isOldRegimeBetter ? calculation.oldRegime.taxPayable : calculation.newRegime.taxPayable)}
                  </p>
                </div>
                <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center">
                  <Calculator className="w-6 h-6 text-primary" />
                </div>
              </div>
            </div>

            <div className={`bg-gradient-to-br ${(isOldRegimeBetter ? calculation.oldRegime.isRefund : calculation.newRegime.isRefund) 
              ? 'from-success/10 to-success/5 border-success/20' 
              : 'from-destructive/10 to-destructive/5 border-destructive/20'} border rounded-xl p-6`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    {(isOldRegimeBetter ? calculation.oldRegime.isRefund : calculation.newRegime.isRefund) ? 'Expected Refund' : 'Tax Due'}
                  </p>
                  <p className={`text-2xl font-bold ${(isOldRegimeBetter ? calculation.oldRegime.isRefund : calculation.newRegime.isRefund) 
                    ? 'text-success' : 'text-destructive'}`}>
                    {formatCurrency(isOldRegimeBetter ? calculation.oldRegime.afterTDS : calculation.newRegime.afterTDS)}
                  </p>
                </div>
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${(isOldRegimeBetter ? calculation.oldRegime.isRefund : calculation.newRegime.isRefund) 
                  ? 'bg-success/20' : 'bg-destructive/20'}`}>
                  <TrendingUp className={`w-6 h-6 ${(isOldRegimeBetter ? calculation.oldRegime.isRefund : calculation.newRegime.isRefund) 
                    ? 'text-success' : 'text-destructive'}`} />
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-warning/10 to-warning/5 border border-warning/20 rounded-xl p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Optimization Level</p>
                  <p className="text-2xl font-bold text-foreground">
                    {totalSavings > 50000 ? 'Excellent' : totalSavings > 20000 ? 'Good' : 'Fair'}
                  </p>
                </div>
                <div className="w-12 h-12 bg-warning/20 rounded-xl flex items-center justify-center">
                  <BarChart3 className="w-6 h-6 text-warning" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Section - Professional Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        {/* Tax Comparison Chart */}
        <div className="chart-container-elevated animate-slide-up">
          <div className="chart-header-professional">
            <div className="chart-title-container">
              <div className="chart-icon-container">
                <BarChart3 className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="chart-title">Tax Regime Comparison</h3>
                <p className="chart-subtitle">Old vs New Regime Analysis</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-success animate-pulse animate-glow" data-testid="status-indicator-tax"></div>
              <span className="text-sm font-medium text-muted-foreground">Live Analysis</span>
            </div>
          </div>
          
          <div className="chart-inner-container">
            <div className="relative h-80 p-6">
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
            
            {/* Professional Chart Footer */}
            <div className="px-6 pb-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Tax amounts in INR</span>
                <span>Hover for details</span>
              </div>
            </div>
          </div>
        </div>

        {/* Deduction Breakdown Chart */}
        <div className="chart-container-featured animate-slide-up">
          <div className="chart-header-professional">
            <div className="chart-title-container">
              <div className="chart-icon-container bg-success/10 border-success/20">
                <PieChart className="w-6 h-6 text-success" />
              </div>
              <div>
                <h3 className="chart-title">Tax Deductions Portfolio</h3>
                <p className="chart-subtitle">Comprehensive Deduction Analysis</p>
              </div>
            </div>
            <div className="flex flex-col items-end">
              <div className="flex items-center space-x-2">
                <Target className="w-4 h-4 text-success" />
                <span className="text-sm font-semibold text-success">Optimized</span>
              </div>
              <span className="text-xs text-muted-foreground mt-1">
                {extractedData.section80CDeductions + additionalInputs.additional80C > 0 ? 'Active Savings' : 'Ready to Optimize'}
              </span>
            </div>
          </div>
          
          <div className="chart-inner-container">
            <div className="relative h-80 p-6">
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
            
            {/* Professional Chart Footer */}
            <div className="px-6 pb-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Total deductions: ₹{(extractedData.section80CDeductions + additionalInputs.additional80C + extractedData.standardDeduction + additionalInputs.homeLoanInterest + additionalInputs.employeeNpsContributions + additionalInputs.employerNpsContributions + additionalInputs.medicalInsurance + additionalInputs.section80D + additionalInputs.section80G).toLocaleString()}</span>
                <span>Click segments for details</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Additional Professional Insights Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="chart-container-professional animate-stagger-in hover:shadow-lg transition-all duration-300">
          <div className="flex items-center space-x-3 mb-4">
            <div className="chart-icon-container bg-warning/10 border-warning/20">
              <DollarSign className="w-5 h-5 text-warning" />
            </div>
            <div>
              <h4 className="text-lg font-semibold text-foreground">Savings Potential</h4>
              <p className="text-sm text-muted-foreground">Tax optimization opportunity</p>
            </div>
          </div>
          <div className="text-center py-4">
            <p className="text-3xl font-bold text-warning">{formatCurrency(totalSavings)}</p>
            <p className="text-sm text-muted-foreground mt-1">Maximum savings possible</p>
          </div>
        </div>

        <div className="chart-container-professional">
          <div className="flex items-center space-x-3 mb-4">
            <div className="chart-icon-container bg-primary/10 border-primary/20">
              <Calculator className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h4 className="text-lg font-semibold text-foreground">Effective Rate</h4>
              <p className="text-sm text-muted-foreground">Optimal tax rate</p>
            </div>
          </div>
          <div className="text-center py-4">
            <p className="text-3xl font-bold text-primary">
              {(((isOldRegimeBetter ? calculation.oldRegime.taxPayable : calculation.newRegime.taxPayable) / (extractedData.grossSalary * 12)) * 100).toFixed(1)}%
            </p>
            <p className="text-sm text-muted-foreground mt-1">Of total income</p>
          </div>
        </div>

        <div className="chart-container-professional">
          <div className="flex items-center space-x-3 mb-4">
            <div className={`chart-icon-container ${(isOldRegimeBetter ? calculation.oldRegime.isRefund : calculation.newRegime.isRefund) 
              ? 'bg-success/10 border-success/20' 
              : 'bg-destructive/10 border-destructive/20'}`}>
              <TrendingUp className={`w-5 h-5 ${(isOldRegimeBetter ? calculation.oldRegime.isRefund : calculation.newRegime.isRefund) 
                ? 'text-success' : 'text-destructive'}`} />
            </div>
            <div>
              <h4 className="text-lg font-semibold text-foreground">Net Position</h4>
              <p className="text-sm text-muted-foreground">After TDS adjustment</p>
            </div>
          </div>
          <div className="text-center py-4">
            <p className={`text-3xl font-bold ${(isOldRegimeBetter ? calculation.oldRegime.isRefund : calculation.newRegime.isRefund) 
              ? 'text-success' : 'text-destructive'}`}>
              {formatCurrency(isOldRegimeBetter ? calculation.oldRegime.afterTDS : calculation.newRegime.afterTDS)}
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              {(isOldRegimeBetter ? calculation.oldRegime.isRefund : calculation.newRegime.isRefund) ? 'Expected refund' : 'Amount due'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
