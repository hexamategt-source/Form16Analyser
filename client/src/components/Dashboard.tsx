import { useEffect, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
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
                'hsl(142, 76%, 36%)', // Green for old regime
                'hsl(0, 84%, 60%)'    // Red for new regime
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
                  'hsl(221, 83%, 53%)', // Blue
                  'hsl(142, 76%, 36%)', // Green
                  'hsl(45, 93%, 47%)',  // Yellow
                  'hsl(280, 87%, 47%)', // Purple
                  'hsl(17, 88%, 40%)',  // Orange
                  'hsl(200, 100%, 50%)' // Light blue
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

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {/* Tax Comparison Chart */}
      <Card>
        <CardContent className="pt-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Tax Comparison: Old vs New Regime</h3>
          <div className="relative h-64">
            <canvas ref={taxComparisonRef} data-testid="chart-tax-comparison"></canvas>
          </div>
        </CardContent>
      </Card>

      {/* Deduction Breakdown Chart */}
      <Card>
        <CardContent className="pt-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Deduction Breakdown</h3>
          <div className="relative h-64">
            <canvas ref={deductionBreakdownRef} data-testid="chart-deduction-breakdown"></canvas>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
