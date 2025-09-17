import { useEffect, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { BarChart3, PieChart, TrendingUp, Calculator } from 'lucide-react';
import Chart from 'chart.js/auto';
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

  useEffect(() => {
    // Clean up existing charts
    if (taxChartRef.current) {
      taxChartRef.current.destroy();
    }
    if (deductionChartRef.current) {
      deductionChartRef.current.destroy();
    }

    // Tax Comparison Chart
    if (taxComparisonRef.current) {
      const ctx = taxComparisonRef.current.getContext('2d');
      if (ctx) {
        taxChartRef.current = new Chart(ctx, {
          type: 'bar',
          data: {
            labels: ['Old Regime', 'New Regime'],
            datasets: [{
              label: 'Tax Payable (₹)',
              data: [calculation.oldRegime.taxPayable, calculation.newRegime.taxPayable],
              backgroundColor: [
                'hsl(var(--success))', // Success green for old regime
                'hsl(var(--destructive))' // Destructive red for new regime
              ],
              borderWidth: 0,
              borderRadius: 8
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                display: false
              }
            },
            scales: {
              y: {
                beginAtZero: true,
                ticks: {
                  callback: function(value: any) {
                    return '₹' + Number(value).toLocaleString();
                  }
                }
              }
            }
          }
        });
      }
    }

    // Deduction Breakdown Chart
    if (deductionBreakdownRef.current) {
      const ctx = deductionBreakdownRef.current.getContext('2d');
      if (ctx) {
        const deductionData = [
          { label: '80C Investments', value: extractedData.section80CDeductions + additionalInputs.additional80C },
          { label: 'Standard Deduction', value: extractedData.standardDeduction },
          { label: 'Home Loan Interest', value: additionalInputs.homeLoanInterest },
          { label: 'Employee NPS', value: additionalInputs.employeeNpsContributions },
          { label: 'Employer NPS', value: additionalInputs.employerNpsContributions },
          { label: 'Medical Insurance', value: additionalInputs.medicalInsurance },
          { label: 'Other Deductions', value: additionalInputs.section80D + additionalInputs.section80G }
        ].filter(item => item.value > 0);

        if (deductionData.length > 0) {
          deductionChartRef.current = new Chart(ctx, {
            type: 'doughnut',
            data: {
              labels: deductionData.map(item => item.label),
              datasets: [{
                data: deductionData.map(item => item.value),
                backgroundColor: [
                  'hsl(var(--chart-1))', // Primary blue
                  'hsl(var(--chart-2))', // Success green
                  'hsl(var(--chart-3))', // Warning orange
                  'hsl(var(--chart-4))', // Purple
                  'hsl(var(--chart-5))', // Pink
                  'hsl(var(--primary))'  // Primary accent
                ],
                borderWidth: 0
              }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: {
                  position: 'bottom'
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

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Tax Comparison Chart */}
        <div className="card-elevated animate-slide-up">
          <div className="p-8">
            <div className="flex items-center space-x-3 mb-6">
              <div className="bg-primary/10 text-primary p-2 rounded-lg">
                <BarChart3 className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-semibold text-foreground">Tax Regime Comparison</h3>
            </div>
            <div className="bg-gradient-to-br from-muted/30 to-muted/10 rounded-xl p-6 border border-border">
              <div className="relative h-80">
                <canvas ref={taxComparisonRef} data-testid="chart-tax-comparison"></canvas>
              </div>
            </div>
          </div>
        </div>

        {/* Deduction Breakdown Chart */}
        <div className="card-elevated animate-slide-up">
          <div className="p-8">
            <div className="flex items-center space-x-3 mb-6">
              <div className="bg-success/10 text-success p-2 rounded-lg">
                <PieChart className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-semibold text-foreground">Deduction Breakdown</h3>
            </div>
            <div className="bg-gradient-to-br from-muted/30 to-muted/10 rounded-xl p-6 border border-border">
              <div className="relative h-80">
                <canvas ref={deductionBreakdownRef} data-testid="chart-deduction-breakdown"></canvas>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
