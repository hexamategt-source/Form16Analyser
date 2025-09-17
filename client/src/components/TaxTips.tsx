import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { 
  TrendingUp, 
  Shield, 
  Home, 
  Target, 
  Calendar, 
  ChevronDown, 
  ChevronUp, 
  Lightbulb,
  DollarSign,
  CheckCircle
} from 'lucide-react';
import { useState } from 'react';
import type { TaxSavingTip } from '@/lib/taxCalculation';

interface TaxTipsProps {
  tips: TaxSavingTip[];
}

const categoryIcons = {
  investment: TrendingUp,
  insurance: Shield,
  loan: Home,
  strategy: Target,
  planning: Calendar
} as const;

const categoryColors = {
  investment: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  insurance: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
  loan: 'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300',
  strategy: 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300',
  planning: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300'
} as const;

const priorityColors = {
  high: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900 dark:text-red-300 dark:border-red-800',
  medium: 'bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-900 dark:text-yellow-300 dark:border-yellow-800',
  low: 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700'
} as const;

const timeframeColors = {
  immediate: 'bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-400',
  current_fy: 'bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400',
  next_fy: 'bg-green-50 text-green-600 dark:bg-green-950 dark:text-green-400'
} as const;

function formatCurrency(amount: number): string {
  return `₹${Math.abs(amount).toLocaleString()}`;
}

export function TaxTips({ tips }: TaxTipsProps) {
  const [expandedTips, setExpandedTips] = useState<Set<number>>(new Set([0]));

  const toggleTip = (index: number) => {
    setExpandedTips(prev => {
      const newSet = new Set(prev);
      if (newSet.has(index)) {
        newSet.delete(index);
      } else {
        newSet.add(index);
      }
      return newSet;
    });
  };

  if (tips.length === 0) {
    return (
      <Card className="mobile-touch-feedback">
        <CardContent className="p-6 text-center">
          <CheckCircle className="w-12 h-12 mx-auto mb-4 text-green-500" />
          <h3 className="text-lg font-semibold mb-2">Excellent Tax Planning!</h3>
          <p className="text-muted-foreground">
            You have optimized most available tax-saving opportunities. Keep monitoring for new options.
          </p>
        </CardContent>
      </Card>
    );
  }

  const totalPotentialSavings = tips.reduce((sum, tip) => sum + tip.potentialSaving, 0);

  return (
    <div className="space-y-4">
      <Card className="mobile-touch-feedback">
        <CardHeader className="pb-3">
          <div className="flex items-center space-x-2">
            <Lightbulb className="w-5 h-5 text-yellow-500" />
            <CardTitle className="text-lg">Smart Tax Optimization Tips</CardTitle>
          </div>
          {totalPotentialSavings > 0 && (
            <div className="bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-950 dark:to-blue-950 rounded-lg p-3 mt-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted-foreground">
                  Total Potential Tax Savings:
                </span>
                <span className="text-lg font-bold text-green-600 dark:text-green-400">
                  {formatCurrency(totalPotentialSavings)}
                </span>
              </div>
            </div>
          )}
        </CardHeader>
      </Card>

      <div className="space-y-3">
        {tips.map((tip, index) => {
          const CategoryIcon = categoryIcons[tip.category];
          const isExpanded = expandedTips.has(index);

          return (
            <Card 
              key={index} 
              className={`mobile-touch-feedback transition-all duration-200 ${
                tip.priority === 'high' ? 'ring-2 ring-red-200 dark:ring-red-800' : ''
              }`}
              data-testid={`tax-tip-${index}`}
            >
              <Collapsible open={isExpanded} onOpenChange={() => toggleTip(index)}>
                <CollapsibleTrigger asChild>
                  <div className="w-full">
                    <CardHeader className="pb-3 cursor-pointer hover:bg-muted/50 transition-colors">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start space-x-3 flex-1">
                          <div className={`p-2 rounded-lg ${categoryColors[tip.category]}`}>
                            <CategoryIcon className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-2 mb-2">
                              <h3 className="font-semibold text-sm sm:text-base leading-tight">{tip.title}</h3>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                              <Badge 
                                variant="outline" 
                                className={`text-xs ${priorityColors[tip.priority]}`}
                              >
                                {tip.priority.toUpperCase()} PRIORITY
                              </Badge>
                              <Badge 
                                variant="outline" 
                                className={`text-xs ${timeframeColors[tip.timeframe]}`}
                              >
                                {tip.timeframe.replace('_', ' ').toUpperCase()}
                              </Badge>
                              {tip.potentialSaving > 0 && (
                                <Badge variant="outline" className="text-xs bg-green-50 text-green-600 border-green-200">
                                  <DollarSign className="w-3 h-3 mr-1" />
                                  Save {formatCurrency(tip.potentialSaving)}
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground leading-relaxed">{tip.description}</p>
                          </div>
                        </div>
                        <Button variant="ghost" size="sm" className="ml-2 shrink-0">
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </Button>
                      </div>
                    </CardHeader>
                  </div>
                </CollapsibleTrigger>
                
                <CollapsibleContent>
                  <CardContent className="pt-0 pb-4 px-6">
                    <div className="pl-11">
                      <h4 className="font-medium text-sm mb-3 text-primary">Action Items:</h4>
                      <ul className="space-y-2">
                        {tip.actionItems.map((action, actionIndex) => (
                          <li key={actionIndex} className="flex items-start space-x-2">
                            <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                            <span className="text-sm text-muted-foreground leading-relaxed">{action}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </CardContent>
                </CollapsibleContent>
              </Collapsible>
            </Card>
          );
        })}
      </div>

      <Card className="mobile-touch-feedback">
        <CardContent className="p-4">
          <div className="text-center space-y-2">
            <p className="text-xs text-muted-foreground">
              💡 <strong>Pro Tip:</strong> Start with high-priority items and plan investments before March 31st for current financial year benefits.
            </p>
            <p className="text-xs text-muted-foreground">
              These recommendations are based on current tax laws and your income profile. Consult a tax advisor for personalized advice.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}