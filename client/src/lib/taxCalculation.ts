import type { ExtractedData, AdditionalInputs, TaxCalculation } from '@shared/schema';

// Indian tax slabs for old regime (FY 2023-24)
const OLD_REGIME_SLABS = [
  { min: 0, max: 250000, rate: 0 },
  { min: 250000, max: 500000, rate: 5 },
  { min: 500000, max: 1000000, rate: 20 },
  { min: 1000000, max: Infinity, rate: 30 },
];

// Indian tax slabs for new regime (FY 2023-24)
const NEW_REGIME_SLABS = [
  { min: 0, max: 300000, rate: 0 },
  { min: 300000, max: 600000, rate: 5 },
  { min: 600000, max: 900000, rate: 10 },
  { min: 900000, max: 1200000, rate: 15 },
  { min: 1200000, max: 1500000, rate: 20 },
  { min: 1500000, max: Infinity, rate: 30 },
];

function calculateTaxFromSlabs(income: number, slabs: typeof OLD_REGIME_SLABS): number {
  let tax = 0;
  
  for (const slab of slabs) {
    if (income > slab.min) {
      const taxableAmount = Math.min(income, slab.max) - slab.min;
      tax += (taxableAmount * slab.rate) / 100;
    }
  }
  
  return Math.round(tax);
}

function calculateOldRegimeTax(extractedData: ExtractedData, additionalInputs: AdditionalInputs): {
  taxableIncome: number;
  taxPayable: number;
  afterTDS: number;
  isRefund: boolean;
} {
  const totalIncome = extractedData.grossSalary + extractedData.otherIncome - extractedData.allowances;
  
  // Calculate total deductions
  const total80C = Math.min(
    extractedData.section80CDeductions + additionalInputs.additional80C,
    150000 // 80C limit
  );
  
  // Calculate employer NPS cap based on employment type
  // Private: 10%, Government: 14% of basic salary
  // If basic salary is not provided, disable employer NPS deduction for safety
  const npsRate = additionalInputs.employmentType === 'government' ? 0.14 : 0.10;
  const employerNpsCap = extractedData.basicSalary > 0 ? extractedData.basicSalary * npsRate : 0;
  const cappedEmployerNps = Math.min(additionalInputs.employerNpsContributions, employerNpsCap);
  
  const totalDeductions = 
    extractedData.standardDeduction +
    total80C +
    additionalInputs.homeLoanInterest +
    Math.min(additionalInputs.employeeNpsContributions, 50000) + // 80CCD(1B) limit
    cappedEmployerNps + // 80CCD(2) - capped at 10% of basic salary
    additionalInputs.medicalInsurance +
    additionalInputs.section80D +
    additionalInputs.section80G;

  const taxableIncome = Math.max(0, totalIncome - totalDeductions);
  const taxPayable = calculateTaxFromSlabs(taxableIncome, OLD_REGIME_SLABS);
  
  // Add 4% cess and round to nearest ₹10 per Section 288B
  const totalTax = Math.round((taxPayable + (taxPayable * 0.04)) / 10) * 10;
  
  const afterTDS = totalTax - extractedData.tdsDeducted;
  
  return {
    taxableIncome,
    taxPayable: totalTax,
    afterTDS,
    isRefund: afterTDS < 0,
  };
}

function calculateNewRegimeTax(extractedData: ExtractedData, additionalInputs: AdditionalInputs): {
  taxableIncome: number;
  taxPayable: number;
  afterTDS: number;
  isRefund: boolean;
} {
  const totalIncome = extractedData.grossSalary + extractedData.otherIncome; // No allowances deduction in new regime
  
  // New regime has very limited deductions
  const standardDeduction = 50000; // Standard deduction available in new regime
  // Calculate employer NPS cap based on employment type
  // Private: 10%, Government: 14% of basic salary  
  // If basic salary is not provided, disable employer NPS deduction for safety
  const npsRate = additionalInputs.employmentType === 'government' ? 0.14 : 0.10;
  const employerNpsCap = extractedData.basicSalary > 0 ? extractedData.basicSalary * npsRate : 0;
  const employerNPS = Math.min(additionalInputs.employerNpsContributions, employerNpsCap); // Only employer NPS allowed in new regime
  
  const taxableIncome = Math.max(0, totalIncome - standardDeduction - employerNPS);
  const taxPayable = calculateTaxFromSlabs(taxableIncome, NEW_REGIME_SLABS);
  
  // Add 4% cess and round to nearest ₹10 per Section 288B
  const totalTax = Math.round((taxPayable + (taxPayable * 0.04)) / 10) * 10;
  
  const afterTDS = totalTax - extractedData.tdsDeducted;
  
  return {
    taxableIncome,
    taxPayable: totalTax,
    afterTDS,
    isRefund: afterTDS < 0,
  };
}

// Helper function to ensure all values are finite numbers
function sanitizeNumber(value: number): number {
  if (!Number.isFinite(value) || isNaN(value)) {
    console.warn('Sanitizing invalid number:', value, 'to 0');
    return 0;
  }
  return Math.max(0, value); // Ensure non-negative
}

// Helper function to sanitize calculation results
function sanitizeCalculationResult(result: {
  taxableIncome: number;
  taxPayable: number;
  afterTDS: number;
  isRefund: boolean;
}) {
  return {
    taxableIncome: sanitizeNumber(result.taxableIncome),
    taxPayable: sanitizeNumber(result.taxPayable),
    afterTDS: Number.isFinite(result.afterTDS) ? result.afterTDS : 0,
    isRefund: result.isRefund
  };
}

export function calculateTax(extractedData: ExtractedData, additionalInputs: AdditionalInputs): TaxCalculation {
  try {
    // Sanitize input data to prevent NaN/undefined issues
    const sanitizedExtracted = {
      ...extractedData,
      grossSalary: sanitizeNumber(extractedData.grossSalary),
      basicSalary: sanitizeNumber(extractedData.basicSalary),
      tdsDeducted: sanitizeNumber(extractedData.tdsDeducted),
      section80CDeductions: sanitizeNumber(extractedData.section80CDeductions),
      standardDeduction: sanitizeNumber(extractedData.standardDeduction),
      allowances: sanitizeNumber(extractedData.allowances),
      otherIncome: sanitizeNumber(extractedData.otherIncome),
    };

    const sanitizedAdditional = {
      ...additionalInputs,
      additional80C: sanitizeNumber(additionalInputs.additional80C),
      homeLoanInterest: sanitizeNumber(additionalInputs.homeLoanInterest),
      employeeNpsContributions: sanitizeNumber(additionalInputs.employeeNpsContributions),
      employerNpsContributions: sanitizeNumber(additionalInputs.employerNpsContributions),
      medicalInsurance: sanitizeNumber(additionalInputs.medicalInsurance),
      section80D: sanitizeNumber(additionalInputs.section80D),
      section80G: sanitizeNumber(additionalInputs.section80G),
    };

    const oldRegime = sanitizeCalculationResult(calculateOldRegimeTax(sanitizedExtracted, sanitizedAdditional));
    const newRegime = sanitizeCalculationResult(calculateNewRegimeTax(sanitizedExtracted, sanitizedAdditional));
    
    const recommendedRegime: 'old' | 'new' = oldRegime.taxPayable <= newRegime.taxPayable ? 'old' : 'new';
    const savings = sanitizeNumber(Math.abs(oldRegime.taxPayable - newRegime.taxPayable));
    
    const result = {
      oldRegime,
      newRegime,
      recommendedRegime,
      savings,
    };

    console.log('Tax calculation completed successfully:', result);
    return result;
  } catch (error) {
    console.error('Error in calculateTax:', error);
    throw new Error(`Tax calculation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export interface TaxSavingTip {
  category: 'investment' | 'insurance' | 'loan' | 'strategy' | 'planning';
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  potentialSaving: number;
  actionItems: string[];
  timeframe: 'immediate' | 'current_fy' | 'next_fy';
}

export function getIntelligentTaxSavingTips(extractedData: ExtractedData, additionalInputs: AdditionalInputs): TaxSavingTip[] {
  const tips: TaxSavingTip[] = [];
  const grossSalary = extractedData.grossSalary;
  const current80C = extractedData.section80CDeductions + additionalInputs.additional80C;
  const calculation = calculateTax(extractedData, additionalInputs);
  
  // Calculate income brackets for personalized advice
  const isHighIncome = grossSalary > 1500000;
  const isMidIncome = grossSalary > 800000 && grossSalary <= 1500000;
  const isLowIncome = grossSalary <= 800000;
  
  // 1. Section 80C Optimization
  if (current80C < 150000) {
    const remaining80C = 150000 - current80C;
    const monthlySaving = Math.ceil(remaining80C / 12);
    
    tips.push({
      category: 'investment',
      priority: 'high',
      title: 'Maximize Section 80C Investments',
      description: `You can save additional tax by investing ₹${remaining80C.toLocaleString()} more in 80C instruments.`,
      potentialSaving: remaining80C * (isHighIncome ? 0.30 : isMidIncome ? 0.20 : 0.05),
      actionItems: [
        `Start SIP of ₹${monthlySaving.toLocaleString()}/month in ELSS mutual funds`,
        'Consider PPF contribution for 15-year tax-free returns',
        'Increase EPF voluntary contribution if available',
        'Look into NSC, tax-saving FDs, or ULIP options'
      ],
      timeframe: 'current_fy'
    });
  }
  
  // 2. NPS (80CCD 1B) Optimization
  if (additionalInputs.employeeNpsContributions < 50000) {
    const remainingNPS = 50000 - additionalInputs.employeeNpsContributions;
    
    tips.push({
      category: 'investment',
      priority: isHighIncome ? 'high' : 'medium',
      title: 'Additional NPS Contribution (80CCD 1B)',
      description: `Invest ₹${remainingNPS.toLocaleString()} more in NPS for additional tax savings over and above 80C limit.`,
      potentialSaving: remainingNPS * (isHighIncome ? 0.30 : isMidIncome ? 0.20 : 0.05),
      actionItems: [
        'Open NPS account if not already available',
        `Set up monthly NPS contribution of ₹${Math.ceil(remainingNPS / 12).toLocaleString()}`,
        'Choose appropriate asset allocation based on age and risk appetite',
        'Consider Tier-II NPS for additional flexibility'
      ],
      timeframe: 'current_fy'
    });
  }
  
  // 3. Health Insurance (80D) Strategy
  const maxHealthInsurance = isHighIncome ? 50000 : 25000; // Higher for senior citizens/high income
  if (additionalInputs.medicalInsurance < maxHealthInsurance) {
    const remainingInsurance = maxHealthInsurance - additionalInputs.medicalInsurance;
    
    tips.push({
      category: 'insurance',
      priority: 'high',
      title: 'Health Insurance Premium Optimization',
      description: `Increase health insurance coverage to claim ₹${remainingInsurance.toLocaleString()} more under Section 80D.`,
      potentialSaving: remainingInsurance * (isHighIncome ? 0.30 : isMidIncome ? 0.20 : 0.05),
      actionItems: [
        'Review current health insurance coverage',
        'Consider family floater or individual policies',
        'Include parents in health insurance for additional deduction',
        'Opt for preventive health check-up add-ons'
      ],
      timeframe: 'immediate'
    });
  }
  
  // 4. Home Loan Interest Strategy
  if (additionalInputs.homeLoanInterest === 0 && isHighIncome) {
    tips.push({
      category: 'loan',
      priority: 'medium',
      title: 'Home Loan Interest Deduction',
      description: 'If you have a home loan, claim interest deduction up to ₹2,00,000 under Section 24(b).',
      potentialSaving: 200000 * 0.30, // Assuming high income tax rate
      actionItems: [
        'Collect interest certificate from bank',
        'Ensure loan is in your name for claiming deduction',
        'Consider pre-payment strategy for optimal tax benefit',
        'Keep all loan-related documents organized'
      ],
      timeframe: 'current_fy'
    });
  }
  
  // 5. Regime Selection Strategy
  if (calculation.recommendedRegime === 'old') {
    tips.push({
      category: 'strategy',
      priority: 'medium',
      title: 'Old Tax Regime is Optimal',
      description: `Continue with old regime and maximize deductions. You're saving ₹${calculation.savings.toLocaleString()} compared to new regime.`,
      potentialSaving: calculation.savings,
      actionItems: [
        'Focus on maximizing available deductions',
        'Plan investments before March 31st',
        'Keep all investment proofs handy for filing',
        'Review regime choice annually as income changes'
      ],
      timeframe: 'current_fy'
    });
  } else {
    tips.push({
      category: 'strategy',
      priority: 'medium',
      title: 'New Tax Regime is Better',
      description: `Opt for new regime for ₹${calculation.savings.toLocaleString()} in savings. Focus on take-home salary optimization.`,
      potentialSaving: calculation.savings,
      actionItems: [
        'Choose new regime while filing ITR',
        'Reduce investment-linked expenses',
        'Focus on increasing basic salary component',
        'Consider employer NPS for the only available deduction'
      ],
      timeframe: 'current_fy'
    });
  }
  
  // 6. Advanced Planning for High Income Earners
  if (isHighIncome) {
    tips.push({
      category: 'planning',
      priority: 'medium',
      title: 'Advanced Tax Planning Strategies',
      description: 'Explore additional sophisticated tax planning options for high-income earners.',
      potentialSaving: 100000, // Estimated
      actionItems: [
        'Consider HUF (Hindu Undivided Family) for income splitting',
        'Explore charitable donations under 80G (100% deduction items)',
        'Plan salary restructuring with tax-free components',
        'Consider alternative investment structures like REITs',
        'Consult a tax advisor for personalized strategies'
      ],
      timeframe: 'next_fy'
    });
  }
  
  // 7. Investment Diversification Tip
  if (current80C > 100000) {
    tips.push({
      category: 'investment',
      priority: 'low',
      title: 'Investment Diversification Within 80C',
      description: 'Diversify your 80C investments across different instruments for better returns and risk management.',
      potentialSaving: 0,
      actionItems: [
        'Allocate 40-50% to ELSS funds for market-linked returns',
        'Contribute to PPF for guaranteed returns',
        'Consider life insurance if needed for family protection',
        'Review and rebalance annually based on performance'
      ],
      timeframe: 'next_fy'
    });
  }
  
  // 8. TDS and Refund Optimization
  if (calculation.oldRegime.isRefund || calculation.newRegime.isRefund) {
    const refundAmount = Math.abs(calculation.recommendedRegime === 'old' ? calculation.oldRegime.afterTDS : calculation.newRegime.afterTDS);
    
    tips.push({
      category: 'planning',
      priority: 'high',
      title: 'TDS Optimization',
      description: `You're eligible for ₹${refundAmount.toLocaleString()} refund. Optimize TDS to improve cash flow.`,
      potentialSaving: 0,
      actionItems: [
        'Submit Form 15G/15H if eligible to reduce TDS',
        'Plan investments early in the year to submit proof to employer',
        'File ITR early to get refund quickly',
        'Consider quarterly TDS planning with payroll team'
      ],
      timeframe: 'immediate'
    });
  }
  
  // Sort tips by priority
  const priorityOrder = { 'high': 3, 'medium': 2, 'low': 1 };
  return tips.sort((a, b) => priorityOrder[b.priority] - priorityOrder[a.priority]);
}

// Backward compatibility function
export function getTaxSavingTips(extractedData: ExtractedData, additionalInputs: AdditionalInputs): string[] {
  const intelligentTips = getIntelligentTaxSavingTips(extractedData, additionalInputs);
  return intelligentTips.map(tip => `${tip.title}: ${tip.description}`);
}
