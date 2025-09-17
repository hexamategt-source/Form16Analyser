import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { 
  BarChart3, 
  TrendingUp, 
  TrendingDown, 
  ArrowRight, 
  Calculator, 
  GitCompare,
  PlusCircle,
  Calendar,
  IndianRupee,
  Target
} from 'lucide-react';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ChartOptions } from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { getSavedSessions, type SavedSession } from '@/lib/localStorage';
import { calculateTax } from '@/lib/taxCalculation';
import type { ExtractedData, AdditionalInputs, TaxCalculation, ComparisonData, ComparisonResult } from '@shared/schema';
import { useToast } from '@/hooks/use-toast';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

interface TaxComparisonProps {
  currentExtractedData: ExtractedData;
  currentAdditionalInputs: AdditionalInputs;
  currentTaxCalculation?: TaxCalculation;
}

export function TaxComparison({ 
  currentExtractedData, 
  currentAdditionalInputs, 
  currentTaxCalculation 
}: TaxComparisonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [savedSessions, setSavedSessions] = useState<SavedSession[]>([]);
  const [selectedSession, setSelectedSession] = useState<string>('');
  const [scenarioData, setScenarioData] = useState<{
    extractedData: ExtractedData;
    additionalInputs: AdditionalInputs;
  }>({
    extractedData: { ...currentExtractedData },
    additionalInputs: { ...currentAdditionalInputs }
  });
  const [comparisonResult, setComparisonResult] = useState<ComparisonResult | null>(null);
  const [activeTab, setActiveTab] = useState<'year-over-year' | 'scenario'>('year-over-year');
  const chartRef = useRef<ChartJS<'bar'> | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen) {
      setSavedSessions(getSavedSessions());
    }
  }, [isOpen]);

  useEffect(() => {
    setScenarioData({
      extractedData: { ...currentExtractedData },
      additionalInputs: { ...currentAdditionalInputs }
    });
  }, [currentExtractedData, currentAdditionalInputs]);

  const createComparisonData = (
    data: ExtractedData,
    inputs: AdditionalInputs,
    taxCalc: TaxCalculation | undefined,
    id: string,
    name: string,
    type: 'saved_session' | 'scenario'
  ): ComparisonData => ({
    id,
    name,
    type,
    extractedData: data,
    additionalInputs: inputs,
    taxCalculation: taxCalc
  });

  const calculateComparison = (baseline: ComparisonData, comparison: ComparisonData): ComparisonResult => {
    // Ensure both have tax calculations
    if (!baseline.taxCalculation) {
      baseline.taxCalculation = calculateTax(baseline.extractedData, baseline.additionalInputs);
    }
    if (!comparison.taxCalculation) {
      comparison.taxCalculation = calculateTax(comparison.extractedData, comparison.additionalInputs);
    }

    const differences = {
      grossSalary: comparison.extractedData.grossSalary - baseline.extractedData.grossSalary,
      taxableIncomeOld: comparison.taxCalculation.oldRegime.taxableIncome - baseline.taxCalculation.oldRegime.taxableIncome,
      taxableIncomeNew: comparison.taxCalculation.newRegime.taxableIncome - baseline.taxCalculation.newRegime.taxableIncome,
      taxPayableOld: comparison.taxCalculation.oldRegime.taxPayable - baseline.taxCalculation.oldRegime.taxPayable,
      taxPayableNew: comparison.taxCalculation.newRegime.taxPayable - baseline.taxCalculation.newRegime.taxPayable,
      savingsChange: comparison.taxCalculation.savings - baseline.taxCalculation.savings,
      regimeChange: baseline.taxCalculation.recommendedRegime !== comparison.taxCalculation.recommendedRegime,
    };

    return {
      baseline,
      comparison,
      differences
    };
  };

  const handleYearOverYearComparison = () => {
    if (!selectedSession) {
      toast({
        title: 'Select Session',
        description: 'Please select a saved session to compare with.',
        variant: 'destructive'
      });
      return;
    }

    const session = savedSessions.find(s => s.id === selectedSession);
    if (!session) {
      toast({
        title: 'Session Not Found',
        description: 'The selected session could not be found.',
        variant: 'destructive'
      });
      return;
    }

    const baseline = createComparisonData(
      session.extractedData,
      session.additionalInputs,
      session.taxCalculation,
      session.id,
      session.name,
      'saved_session'
    );

    const current = createComparisonData(
      currentExtractedData,
      currentAdditionalInputs,
      currentTaxCalculation,
      'current',
      'Current Session',
      'saved_session'
    );

    const result = calculateComparison(baseline, current);
    setComparisonResult(result);

    toast({
      title: 'Comparison Generated',
      description: `Comparing "${session.name}" with your current calculation.`
    });
  };

  const handleScenarioAnalysis = () => {
    const baseline = createComparisonData(
      currentExtractedData,
      currentAdditionalInputs,
      currentTaxCalculation,
      'current',
      'Current Situation',
      'saved_session'
    );

    const scenario = createComparisonData(
      scenarioData.extractedData,
      scenarioData.additionalInputs,
      undefined, // Will be calculated
      'scenario',
      'What-If Scenario',
      'scenario'
    );

    const result = calculateComparison(baseline, scenario);
    setComparisonResult(result);

    toast({
      title: 'Scenario Analysis Complete',
      description: 'Your what-if scenario has been analyzed.'
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  const formatChange = (amount: number) => {
    const prefix = amount >= 0 ? '+' : '';
    return `${prefix}${formatCurrency(amount)}`;
  };

  const renderComparisonChart = () => {
    if (!comparisonResult) return null;

    const data = {
      labels: ['Old Regime Tax', 'New Regime Tax', 'Tax Savings'],
      datasets: [
        {
          label: comparisonResult.baseline.name,
          data: [
            comparisonResult.baseline.taxCalculation!.oldRegime.taxPayable,
            comparisonResult.baseline.taxCalculation!.newRegime.taxPayable,
            comparisonResult.baseline.taxCalculation!.savings
          ],
          backgroundColor: 'rgba(59, 130, 246, 0.6)',
          borderColor: 'rgba(59, 130, 246, 1)',
          borderWidth: 1,
        },
        {
          label: comparisonResult.comparison.name,
          data: [
            comparisonResult.comparison.taxCalculation!.oldRegime.taxPayable,
            comparisonResult.comparison.taxCalculation!.newRegime.taxPayable,
            comparisonResult.comparison.taxCalculation!.savings
          ],
          backgroundColor: 'rgba(16, 185, 129, 0.6)',
          borderColor: 'rgba(16, 185, 129, 1)',
          borderWidth: 1,
        }
      ]
    };

    const options: ChartOptions<'bar'> = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'top' as const,
        },
        title: {
          display: true,
          text: 'Tax Comparison Analysis'
        },
        tooltip: {
          callbacks: {
            label: (context) => {
              return `${context.dataset.label}: ${formatCurrency(context.parsed.y)}`;
            }
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: (value) => formatCurrency(Number(value))
          }
        }
      }
    };

    return (
      <div className="h-64 w-full">
        <Bar ref={chartRef} data={data} options={options} />
      </div>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="outline" 
          className="mobile-touch-feedback"
          data-testid="button-tax-comparison"
        >
          <GitCompare className="w-4 h-4 mr-2" />
          Compare & Analyze
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-6xl max-h-[90vh] mobile-scroll-container">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <BarChart3 className="w-5 h-5" />
            <span>Tax Comparison & Scenario Analysis</span>
          </DialogTitle>
          <DialogDescription>
            Compare your tax calculations year-over-year or analyze what-if scenarios.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={(value: any) => setActiveTab(value)}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="year-over-year" data-testid="tab-year-over-year">
              <Calendar className="w-4 h-4 mr-2" />
              Year-over-Year
            </TabsTrigger>
            <TabsTrigger value="scenario" data-testid="tab-scenario">
              <Calculator className="w-4 h-4 mr-2" />
              Scenario Analysis
            </TabsTrigger>
          </TabsList>

          <TabsContent value="year-over-year" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <TrendingUp className="w-5 h-5" />
                  <span>Compare with Previous Session</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="session-select">Select Previous Session</Label>
                  <Select value={selectedSession} onValueChange={setSelectedSession}>
                    <SelectTrigger data-testid="select-session">
                      <SelectValue placeholder="Choose a saved session to compare..." />
                    </SelectTrigger>
                    <SelectContent>
                      {savedSessions.map((session) => (
                        <SelectItem key={session.id} value={session.id}>
                          <div className="flex items-center justify-between w-full">
                            <span>{session.name}</span>
                            <span className="text-sm text-muted-foreground ml-4">
                              {new Date(session.timestamp).toLocaleDateString()}
                            </span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <Button 
                  onClick={handleYearOverYearComparison}
                  disabled={!selectedSession}
                  className="w-full"
                  data-testid="button-compare-sessions"
                >
                  <GitCompare className="w-4 h-4 mr-2" />
                  Compare Sessions
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="scenario" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Target className="w-5 h-5" />
                  <span>What-If Scenario Analysis</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-4">
                    <h4 className="font-semibold">Income & Basic Info</h4>
                    <div className="space-y-2">
                      <Label htmlFor="scenario-gross-salary">Gross Salary</Label>
                      <Input
                        id="scenario-gross-salary"
                        type="number"
                        value={scenarioData.extractedData.grossSalary}
                        onChange={(e) => setScenarioData(prev => ({
                          ...prev,
                          extractedData: {
                            ...prev.extractedData,
                            grossSalary: parseFloat(e.target.value) || 0
                          }
                        }))}
                        data-testid="input-scenario-gross-salary"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="scenario-basic-salary">Basic Salary</Label>
                      <Input
                        id="scenario-basic-salary"
                        type="number"
                        value={scenarioData.extractedData.basicSalary}
                        onChange={(e) => setScenarioData(prev => ({
                          ...prev,
                          extractedData: {
                            ...prev.extractedData,
                            basicSalary: parseFloat(e.target.value) || 0
                          }
                        }))}
                        data-testid="input-scenario-basic-salary"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="scenario-other-income">Other Income</Label>
                      <Input
                        id="scenario-other-income"
                        type="number"
                        value={scenarioData.extractedData.otherIncome}
                        onChange={(e) => setScenarioData(prev => ({
                          ...prev,
                          extractedData: {
                            ...prev.extractedData,
                            otherIncome: parseFloat(e.target.value) || 0
                          }
                        }))}
                        data-testid="input-scenario-other-income"
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="font-semibold">Investment & Deductions</h4>
                    <div className="space-y-2">
                      <Label htmlFor="scenario-80c">Additional 80C Investment</Label>
                      <Input
                        id="scenario-80c"
                        type="number"
                        value={scenarioData.additionalInputs.additional80C}
                        onChange={(e) => setScenarioData(prev => ({
                          ...prev,
                          additionalInputs: {
                            ...prev.additionalInputs,
                            additional80C: parseFloat(e.target.value) || 0
                          }
                        }))}
                        data-testid="input-scenario-80c"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="scenario-home-loan">Home Loan Interest</Label>
                      <Input
                        id="scenario-home-loan"
                        type="number"
                        value={scenarioData.additionalInputs.homeLoanInterest}
                        onChange={(e) => setScenarioData(prev => ({
                          ...prev,
                          additionalInputs: {
                            ...prev.additionalInputs,
                            homeLoanInterest: parseFloat(e.target.value) || 0
                          }
                        }))}
                        data-testid="input-scenario-home-loan"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="scenario-nps">Employee NPS (80CCD 1B)</Label>
                      <Input
                        id="scenario-nps"
                        type="number"
                        value={scenarioData.additionalInputs.employeeNpsContributions}
                        onChange={(e) => setScenarioData(prev => ({
                          ...prev,
                          additionalInputs: {
                            ...prev.additionalInputs,
                            employeeNpsContributions: parseFloat(e.target.value) || 0
                          }
                        }))}
                        data-testid="input-scenario-nps"
                      />
                    </div>
                  </div>
                </div>

                <Button 
                  onClick={handleScenarioAnalysis}
                  className="w-full"
                  data-testid="button-analyze-scenario"
                >
                  <Calculator className="w-4 h-4 mr-2" />
                  Analyze Scenario
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Comparison Results */}
        {comparisonResult && (
          <div className="space-y-6 mt-6">
            <div className="flex items-center space-x-2 text-lg font-semibold">
              <GitCompare className="w-5 h-5" />
              <span>Comparison Results</span>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <IndianRupee className="w-5 h-5 text-blue-600" />
                    <div>
                      <p className="text-sm text-muted-foreground">Gross Salary Change</p>
                      <p className="text-xl font-bold">
                        {formatChange(comparisonResult.differences.grossSalary)}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    {comparisonResult.differences.savingsChange >= 0 ? (
                      <TrendingUp className="w-5 h-5 text-green-600" />
                    ) : (
                      <TrendingDown className="w-5 h-5 text-red-600" />
                    )}
                    <div>
                      <p className="text-sm text-muted-foreground">Tax Savings Change</p>
                      <p className={`text-xl font-bold ${
                        comparisonResult.differences.savingsChange >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {formatChange(comparisonResult.differences.savingsChange)}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <ArrowRight className="w-5 h-5 text-purple-600" />
                    <div>
                      <p className="text-sm text-muted-foreground">Regime Recommendation</p>
                      <div className="flex items-center space-x-2">
                        <Badge variant={comparisonResult.baseline.taxCalculation!.recommendedRegime === 'old' ? 'secondary' : 'default'}>
                          {comparisonResult.baseline.taxCalculation!.recommendedRegime === 'old' ? 'Old' : 'New'}
                        </Badge>
                        <ArrowRight className="w-3 h-3" />
                        <Badge variant={comparisonResult.comparison.taxCalculation!.recommendedRegime === 'old' ? 'secondary' : 'default'}>
                          {comparisonResult.comparison.taxCalculation!.recommendedRegime === 'old' ? 'Old' : 'New'}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Detailed Comparison Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Detailed Tax Comparison</CardTitle>
              </CardHeader>
              <CardContent>
                {renderComparisonChart()}
              </CardContent>
            </Card>

            {/* Detailed Numbers */}
            <Card>
              <CardHeader>
                <CardTitle>Detailed Analysis</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-2">Metric</th>
                        <th className="text-right p-2">{comparisonResult.baseline.name}</th>
                        <th className="text-right p-2">{comparisonResult.comparison.name}</th>
                        <th className="text-right p-2">Difference</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b">
                        <td className="p-2">Gross Salary</td>
                        <td className="text-right p-2">{formatCurrency(comparisonResult.baseline.extractedData.grossSalary)}</td>
                        <td className="text-right p-2">{formatCurrency(comparisonResult.comparison.extractedData.grossSalary)}</td>
                        <td className="text-right p-2">{formatChange(comparisonResult.differences.grossSalary)}</td>
                      </tr>
                      <tr className="border-b">
                        <td className="p-2">Old Regime Taxable Income</td>
                        <td className="text-right p-2">{formatCurrency(comparisonResult.baseline.taxCalculation!.oldRegime.taxableIncome)}</td>
                        <td className="text-right p-2">{formatCurrency(comparisonResult.comparison.taxCalculation!.oldRegime.taxableIncome)}</td>
                        <td className="text-right p-2">{formatChange(comparisonResult.differences.taxableIncomeOld)}</td>
                      </tr>
                      <tr className="border-b">
                        <td className="p-2">New Regime Taxable Income</td>
                        <td className="text-right p-2">{formatCurrency(comparisonResult.baseline.taxCalculation!.newRegime.taxableIncome)}</td>
                        <td className="text-right p-2">{formatCurrency(comparisonResult.comparison.taxCalculation!.newRegime.taxableIncome)}</td>
                        <td className="text-right p-2">{formatChange(comparisonResult.differences.taxableIncomeNew)}</td>
                      </tr>
                      <tr className="border-b">
                        <td className="p-2">Old Regime Tax Payable</td>
                        <td className="text-right p-2">{formatCurrency(comparisonResult.baseline.taxCalculation!.oldRegime.taxPayable)}</td>
                        <td className="text-right p-2">{formatCurrency(comparisonResult.comparison.taxCalculation!.oldRegime.taxPayable)}</td>
                        <td className="text-right p-2">{formatChange(comparisonResult.differences.taxPayableOld)}</td>
                      </tr>
                      <tr className="border-b">
                        <td className="p-2">New Regime Tax Payable</td>
                        <td className="text-right p-2">{formatCurrency(comparisonResult.baseline.taxCalculation!.newRegime.taxPayable)}</td>
                        <td className="text-right p-2">{formatCurrency(comparisonResult.comparison.taxCalculation!.newRegime.taxPayable)}</td>
                        <td className="text-right p-2">{formatChange(comparisonResult.differences.taxPayableNew)}</td>
                      </tr>
                      <tr className="border-b font-semibold">
                        <td className="p-2">Tax Savings</td>
                        <td className="text-right p-2">{formatCurrency(comparisonResult.baseline.taxCalculation!.savings)}</td>
                        <td className="text-right p-2">{formatCurrency(comparisonResult.comparison.taxCalculation!.savings)}</td>
                        <td className={`text-right p-2 ${
                          comparisonResult.differences.savingsChange >= 0 ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {formatChange(comparisonResult.differences.savingsChange)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}