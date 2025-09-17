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
  
  // Apply Section 80D caps properly - Basic limit ₹25k, enhanced with age criteria
  const total80D = Math.min(
    additionalInputs.medicalInsurance + additionalInputs.section80D,
    25000 // Base limit for self/family/dependent children (can be enhanced to 50k for senior citizens)
  );
  
  const totalDeductions = 
    extractedData.standardDeduction +
    total80C +
    additionalInputs.homeLoanInterest +
    Math.min(additionalInputs.employeeNpsContributions, 50000) + // 80CCD(1B) limit
    cappedEmployerNps + // 80CCD(2) - capped at 10% of basic salary
    total80D +
    additionalInputs.section80G;

  const taxableIncome = Math.max(0, totalIncome - totalDeductions);
  const baseTax = calculateTaxFromSlabs(taxableIncome, OLD_REGIME_SLABS);
  
  // CORRECT SEQUENCE: Apply Section 87A rebate BEFORE cess calculation
  // Old regime rebate: ₹12,500 for taxable income ≤ ₹5L
  const section87ARebate = taxableIncome <= 500000 ? Math.min(baseTax, 12500) : 0;
  const taxAfterRebate = Math.max(0, baseTax - section87ARebate);
  
  
  // Add 4% cess AFTER rebate
  const taxWithCess = taxAfterRebate + (taxAfterRebate * 0.04);
  
  // Round to nearest ₹10 per Section 288B
  const totalTax = Math.round(taxWithCess / 10) * 10;
  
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
  const baseTax = calculateTaxFromSlabs(taxableIncome, NEW_REGIME_SLABS);
  
  // CORRECT SEQUENCE: Apply Section 87A rebate BEFORE cess calculation
  const section87ARebate = taxableIncome <= 700000 ? Math.min(baseTax, 25000) : 0;
  const taxAfterRebate = Math.max(0, baseTax - section87ARebate);
  
  // Add 4% cess AFTER rebate
  const taxWithCess = taxAfterRebate + (taxAfterRebate * 0.04);
  
  // NEW REGIME MARGINAL RELIEF: For incomes just above ₹7L, ensure tax doesn't exceed excess over ₹7L
  // The total tax (including cess) cannot exceed the excess income above ₹7L
  let finalTax = taxWithCess;
  if (taxableIncome > 700000) {
    const excessIncome = taxableIncome - 700000;
    // Marginal relief: Tax cannot exceed the excess income above ₹7L
    finalTax = Math.min(taxWithCess, Math.max(0, excessIncome));
  }
  
  // Round to nearest ₹10 per Section 288B
  const totalTax = Math.round(finalTax / 10) * 10;
  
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

// Function to calculate marginal tax rate including 4% cess for a given income level
function calculateMarginalTaxRate(income: number, regime: 'old' | 'new'): number {
  const slabs = regime === 'old' ? OLD_REGIME_SLABS : NEW_REGIME_SLABS;
  
  // Find the applicable slab for the income
  for (const slab of slabs) {
    if (income > slab.min && income <= slab.max) {
      // Add 4% cess to the marginal rate
      return (slab.rate + (slab.rate * 0.04)) / 100;
    }
  }
  
  // If income exceeds all slabs, return the highest rate with cess
  const highestSlab = slabs[slabs.length - 1];
  return (highestSlab.rate + (highestSlab.rate * 0.04)) / 100;
}

// Function to calculate 80D limit based on proper criteria
// Note: This is simplified since age fields are not in current schema
function calculate80DLimit(): number {
  // Conservative approach: Use base limit of 25k for self/family
  // In practice, this should be enhanced with age and family criteria
  return 25000; // Base limit for self/family/dependent children
}

export function getIntelligentTaxSavingTips(extractedData: ExtractedData, additionalInputs: AdditionalInputs): TaxSavingTip[] {
  const tips: TaxSavingTip[] = [];
  const grossSalary = extractedData.grossSalary;
  const calculation = calculateTax(extractedData, additionalInputs);
  const recommendedRegime = calculation.recommendedRegime;
  
  // Get the taxable income for marginal rate calculation
  const relevantCalculation = recommendedRegime === 'old' ? calculation.oldRegime : calculation.newRegime;
  const marginalTaxRate = calculateMarginalTaxRate(relevantCalculation.taxableIncome, recommendedRegime);
  
  // Regime selection strategy (always show first)
  if (recommendedRegime === 'old') {
    tips.push({
      category: 'strategy',
      priority: 'high',
      title: 'Old Tax Regime is Optimal',
      description: `Continue with old regime and maximize deductions. You're saving ₹${calculation.savings.toLocaleString()} compared to new regime.`,
      potentialSaving: calculation.savings,
      actionItems: [
        'Focus on maximizing available deductions below',
        'Plan investments before March 31st',
        'Keep all investment proofs handy for filing',
        'Review regime choice annually as income changes'
      ],
      timeframe: 'current_fy'
    });
  } else {
    tips.push({
      category: 'strategy',
      priority: 'high',
      title: 'New Tax Regime is Better',
      description: `Opt for new regime for ₹${calculation.savings.toLocaleString()} in savings. Limited deductions available - focus on take-home optimization.`,
      potentialSaving: calculation.savings,
      actionItems: [
        'Choose new regime while filing ITR',
        'Avoid unnecessary investment-linked expenses',
        'Focus on increasing basic salary component',
        'Consider only employer NPS (the main available deduction)'
      ],
      timeframe: 'current_fy'
    });
  }

  // REGIME-SPECIFIC RECOMMENDATIONS
  if (recommendedRegime === 'old') {
    // OLD REGIME: Full deductions available
    
    // 1. Section 80C Optimization
    const current80C = extractedData.section80CDeductions + additionalInputs.additional80C;
    if (current80C < 150000) {
      const remaining80C = 150000 - current80C;
      const monthlySaving = Math.ceil(remaining80C / 12);
      const potentialSaving = remaining80C * marginalTaxRate;
      
      tips.push({
        category: 'investment',
        priority: 'high',
        title: 'Maximize Section 80C Investments',
        description: `You can save ₹${Math.round(potentialSaving).toLocaleString()} in tax by investing ₹${remaining80C.toLocaleString()} more in 80C instruments.`,
        potentialSaving: Math.round(potentialSaving),
        actionItems: [
          `Start SIP of ₹${monthlySaving.toLocaleString()}/month in ELSS mutual funds`,
          'Consider PPF contribution for 15-year tax-free returns',
          'Increase EPF voluntary contribution if available',
          'Look into NSC, tax-saving FDs, or ULIP options'
        ],
        timeframe: 'current_fy'
      });
    }
    
    // 2. NPS Employee Contribution (80CCD 1B) Optimization
    if (additionalInputs.employeeNpsContributions < 50000) {
      const remainingNPS = 50000 - additionalInputs.employeeNpsContributions;
      const potentialSaving = remainingNPS * marginalTaxRate;
      
      tips.push({
        category: 'investment',
        priority: 'high',
        title: 'Additional NPS Contribution (80CCD 1B)',
        description: `Save ₹${Math.round(potentialSaving).toLocaleString()} in tax by investing ₹${remainingNPS.toLocaleString()} more in NPS (over and above 80C limit).`,
        potentialSaving: Math.round(potentialSaving),
        actionItems: [
          'Open NPS account if not already available',
          `Set up monthly NPS contribution of ₹${Math.ceil(remainingNPS / 12).toLocaleString()}`,
          'Choose appropriate asset allocation based on age and risk appetite',
          'Consider Tier-II NPS for additional flexibility'
        ],
        timeframe: 'current_fy'
      });
    }
    
    // 3. Health Insurance (80D) Strategy - Fixed logic
    const max80DLimit = calculate80DLimit(); // 25k base limit (could be enhanced with age criteria)
    const current80D = additionalInputs.medicalInsurance + additionalInputs.section80D;
    if (current80D < max80DLimit) {
      const remaining80D = max80DLimit - current80D;
      const potentialSaving = remaining80D * marginalTaxRate;
      
      tips.push({
        category: 'insurance',
        priority: 'high',
        title: 'Health Insurance Premium Optimization (80D)',
        description: `Save ₹${Math.round(potentialSaving).toLocaleString()} in tax by increasing health insurance to claim ₹${remaining80D.toLocaleString()} more under Section 80D.`,
        potentialSaving: Math.round(potentialSaving),
        actionItems: [
          'Review current health insurance coverage',
          'Consider family floater or individual policies',
          'Include parents in health insurance for additional deduction (up to ₹50k for senior citizen parents)',
          'Opt for preventive health check-up add-ons (₹5k additional)'
        ],
        timeframe: 'immediate'
      });
    }
    
    // 4. Home Loan Interest Strategy
    if (additionalInputs.homeLoanInterest < 200000) {
      const potentialHomeLoanBenefit = (200000 - additionalInputs.homeLoanInterest) * marginalTaxRate;
      
      tips.push({
        category: 'loan',
        priority: 'medium',
        title: 'Home Loan Interest Deduction (Section 24b)',
        description: `If you have a home loan, you could save up to ₹${Math.round(potentialHomeLoanBenefit).toLocaleString()} by claiming interest deduction up to ₹2,00,000.`,
        potentialSaving: Math.round(potentialHomeLoanBenefit),
        actionItems: [
          'Collect interest certificate from bank',
          'Ensure loan is in your name for claiming deduction',
          'Consider pre-payment strategy for optimal tax benefit',
          'Keep all loan-related documents organized'
        ],
        timeframe: 'current_fy'
      });
    }
    
    // 5. Investment Diversification within 80C
    if (current80C > 100000) {
      tips.push({
        category: 'investment',
        priority: 'low',
        title: 'Investment Diversification Within 80C',
        description: 'Diversify your 80C investments across different instruments for better returns and risk management.',
        potentialSaving: 0,
        actionItems: [
          'Allocate 40-50% to ELSS funds for market-linked returns',
          'Contribute to PPF for guaranteed returns (15-year lock-in)',
          'Consider life insurance if needed for family protection',
          'Review and rebalance annually based on performance'
        ],
        timeframe: 'next_fy'
      });
    }
    
  } else {
    // NEW REGIME: Very limited deductions available
    
    // Only employer NPS (80CCD 2) is available in new regime
    const employerNpsCap = extractedData.basicSalary > 0 ? 
      extractedData.basicSalary * (additionalInputs.employmentType === 'government' ? 0.14 : 0.10) : 0;
      
    if (additionalInputs.employerNpsContributions < employerNpsCap && employerNpsCap > 0) {
      const remainingEmployerNps = employerNpsCap - additionalInputs.employerNpsContributions;
      const potentialSaving = remainingEmployerNps * marginalTaxRate;
      
      tips.push({
        category: 'investment',
        priority: 'medium',
        title: 'Employer NPS Contribution (Only Deduction in New Regime)',
        description: `Save ₹${Math.round(potentialSaving).toLocaleString()} by maximizing employer NPS contribution (80CCD 2) - the only major deduction available in new regime.`,
        potentialSaving: Math.round(potentialSaving),
        actionItems: [
          'Request employer to maximize NPS contribution',
          `Ask for additional ₹${Math.round(remainingEmployerNps).toLocaleString()} employer NPS contribution`,
          'This is deductible even in new regime',
          'Focus on salary optimization instead of investment-linked deductions'
        ],
        timeframe: 'current_fy'
      });
    }
    
    // Salary optimization tips for new regime
    tips.push({
      category: 'strategy',
      priority: 'medium',
      title: 'New Regime Salary Optimization',
      description: 'Since most deductions are not available in new regime, focus on optimizing salary structure and employer benefits.',
      potentialSaving: 0,
      actionItems: [
        'Maximize employer NPS contribution (only major deduction available)',
        'Opt for company-provided benefits (laptop, phone, internet) instead of cash',
        'Consider meal vouchers up to ₹2,200/month (tax-exempt)',
        'Maximize employer-provided transport allowance if applicable',
        'Avoid investment-linked salary components (they provide no tax benefit)'
      ],
      timeframe: 'next_fy'
    });
  }
  
  // UNIVERSAL TIPS (applicable to both regimes)
  
  // TDS and Refund Optimization - only show if recommended regime has refund
  if (relevantCalculation.isRefund) {
    const refundAmount = Math.abs(relevantCalculation.afterTDS);
    
    tips.push({
      category: 'planning',
      priority: 'high',
      title: 'TDS Optimization & Refund',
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
  
  // Advanced planning for high income earners
  if (grossSalary > 1500000) {
    tips.push({
      category: 'planning',
      priority: 'low',
      title: 'Advanced Tax Planning Strategies',
      description: 'Explore additional sophisticated tax planning options for high-income earners.',
      potentialSaving: 0,
      actionItems: [
        'Consider HUF (Hindu Undivided Family) for income splitting',
        'Explore charitable donations under 80G (100% deduction items)',
        'Plan salary restructuring with tax-free components',
        'Consider alternative investment structures',
        'Consult a tax advisor for personalized strategies'
      ],
      timeframe: 'next_fy'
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

// COMPREHENSIVE TEST CASES TO VALIDATE TAX CALCULATIONS

interface TestCase {
  name: string;
  extractedData: ExtractedData;
  additionalInputs: AdditionalInputs;
  expectedOldRegime: { taxableIncome: number; taxPayable: number };
  expectedNewRegime: { taxableIncome: number; taxPayable: number };
}

const TEST_CASES: TestCase[] = [
  // Test Case 1: Zero tax scenarios - Old regime ≤ ₹5L taxable income
  {
    name: "Zero tax - Old regime at ₹5L taxable income (87A rebate fully applied)",
    extractedData: {
      grossSalary: 550000,
      basicSalary: 250000,
      tdsDeducted: 0,
      section80CDeductions: 0,
      standardDeduction: 50000,
      allowances: 0,
      otherIncome: 0,
    },
    additionalInputs: {
      additional80C: 0,
      homeLoanInterest: 0,
      employeeNpsContributions: 0,
      employerNpsContributions: 0,
      medicalInsurance: 0,
      section80D: 0,
      section80G: 0,
      employmentType: 'private',
    },
    expectedOldRegime: { taxableIncome: 500000, taxPayable: 0 }, // 87A rebate makes it zero
    expectedNewRegime: { taxableIncome: 500000, taxPayable: 0 }, // Below ₹7L, so zero tax
  },

  // Test Case 2: Zero tax scenarios - New regime ≤ ₹7L taxable income
  {
    name: "Zero tax - New regime at ₹7L taxable income (87A rebate fully applied)",
    extractedData: {
      grossSalary: 750000,
      basicSalary: 350000,
      tdsDeducted: 0,
      section80CDeductions: 0,
      standardDeduction: 50000,
      allowances: 0,
      otherIncome: 0,
    },
    additionalInputs: {
      additional80C: 0,
      homeLoanInterest: 0,
      employeeNpsContributions: 0,
      employerNpsContributions: 0,
      medicalInsurance: 0,
      section80D: 0,
      section80G: 0,
      employmentType: 'private',
    },
    expectedOldRegime: { taxableIncome: 700000, taxPayable: 54600 }, // No rebate for >₹5L: 52500*1.04 = 54600
    expectedNewRegime: { taxableIncome: 700000, taxPayable: 0 }, // 87A rebate makes it zero
  },

  // Test Case 3: New regime marginal relief at ₹7.5L
  {
    name: "New regime marginal relief at ₹7.5L taxable income",
    extractedData: {
      grossSalary: 800000,
      basicSalary: 400000,
      tdsDeducted: 0,
      section80CDeductions: 0,
      standardDeduction: 50000,
      allowances: 0,
      otherIncome: 0,
    },
    additionalInputs: {
      additional80C: 0,
      homeLoanInterest: 0,
      employeeNpsContributions: 0,
      employerNpsContributions: 0,
      medicalInsurance: 0,
      section80D: 0,
      section80G: 0,
      employmentType: 'private',
    },
    expectedOldRegime: { taxableIncome: 750000, taxPayable: 65000 }, // No rebate for >₹5L: 62500*1.04 = 65000
    expectedNewRegime: { taxableIncome: 750000, taxPayable: 50000 }, // Marginal relief: tax capped at excess income (₹50,000)
  },

  // Test Case 4: Additional marginal relief validation at specific thresholds
  {
    name: "Marginal relief at ₹7,00,100 - minimal excess",
    extractedData: {
      grossSalary: 750100,
      basicSalary: 350000,
      tdsDeducted: 0,
      section80CDeductions: 0,
      standardDeduction: 50000,
      allowances: 0,
      otherIncome: 0,
    },
    additionalInputs: {
      additional80C: 0,
      homeLoanInterest: 0,
      employeeNpsContributions: 0,
      employerNpsContributions: 0,
      medicalInsurance: 0,
      section80D: 0,
      section80G: 0,
      employmentType: 'private',
    },
    expectedOldRegime: { taxableIncome: 700100, taxPayable: 54640 },
    expectedNewRegime: { taxableIncome: 700100, taxPayable: 100 }, // Tax capped at excess income (₹100)
  },

  {
    name: "Marginal relief at ₹7,10,000 - moderate excess",
    extractedData: {
      grossSalary: 760000,
      basicSalary: 350000,
      tdsDeducted: 0,
      section80CDeductions: 0,
      standardDeduction: 50000,
      allowances: 0,
      otherIncome: 0,
    },
    additionalInputs: {
      additional80C: 0,
      homeLoanInterest: 0,
      employeeNpsContributions: 0,
      employerNpsContributions: 0,
      medicalInsurance: 0,
      section80D: 0,
      section80G: 0,
      employmentType: 'private',
    },
    expectedOldRegime: { taxableIncome: 710000, taxPayable: 59540 },
    expectedNewRegime: { taxableIncome: 710000, taxPayable: 10000 }, // Tax capped at excess income (₹10,000)
  },

  // Test Case 5: Section 80D cap enforcement
  {
    name: "Section 80D cap enforcement - old regime",
    extractedData: {
      grossSalary: 800000,
      basicSalary: 400000,
      tdsDeducted: 0,
      section80CDeductions: 0,
      standardDeduction: 50000,
      allowances: 0,
      otherIncome: 0,
    },
    additionalInputs: {
      additional80C: 0,
      homeLoanInterest: 0,
      employeeNpsContributions: 0,
      employerNpsContributions: 0,
      medicalInsurance: 30000, // Above ₹25k limit
      section80D: 20000, // Combined exceeds ₹25k cap
      section80G: 0,
      employmentType: 'private',
    },
    expectedOldRegime: { taxableIncome: 725000, taxPayable: 59800 }, // 80D capped at ₹25k: 57500*1.04 = 59800
    expectedNewRegime: { taxableIncome: 750000, taxPayable: 50000 }, // New regime: no 80D benefit, marginal relief caps tax at excess income
  },

  // Test Case 5: High income - comparing both regimes
  {
    name: "High income comparison - ₹15L gross",
    extractedData: {
      grossSalary: 1500000,
      basicSalary: 600000,
      tdsDeducted: 50000,
      section80CDeductions: 100000,
      standardDeduction: 50000,
      allowances: 0,
      otherIncome: 0,
    },
    additionalInputs: {
      additional80C: 50000, // Total 80C = ₹1.5L
      homeLoanInterest: 150000,
      employeeNpsContributions: 50000,
      employerNpsContributions: 60000, // 10% of basic
      medicalInsurance: 15000,
      section80D: 10000, // Total 80D = ₹25k (within cap)
      section80G: 0,
      employmentType: 'private',
    },
    expectedOldRegime: { taxableIncome: 1015000, taxPayable: 121680 }, // With all deductions: 117000*1.04 = 121680
    expectedNewRegime: { taxableIncome: 1390000, taxPayable: 107120 }, // Higher income but lower rates
  }
];

// Function to run comprehensive tests
export function runTaxCalculationTests(): { passed: number; failed: number; details: string[] } {
  const results: string[] = [];
  let passed = 0;
  let failed = 0;

  for (const testCase of TEST_CASES) {
    try {
      const calculation = calculateTax(testCase.extractedData, testCase.additionalInputs);
      
      // Validate old regime
      const oldRegimeMatch = 
        Math.abs(calculation.oldRegime.taxableIncome - testCase.expectedOldRegime.taxableIncome) <= 10 &&
        Math.abs(calculation.oldRegime.taxPayable - testCase.expectedOldRegime.taxPayable) <= 10;

      // Validate new regime  
      const newRegimeMatch = 
        Math.abs(calculation.newRegime.taxableIncome - testCase.expectedNewRegime.taxableIncome) <= 10 &&
        Math.abs(calculation.newRegime.taxPayable - testCase.expectedNewRegime.taxPayable) <= 10;

      if (oldRegimeMatch && newRegimeMatch) {
        passed++;
        results.push(`✅ ${testCase.name}`);
      } else {
        failed++;
        results.push(`❌ ${testCase.name}`);
        results.push(`   Expected Old: {taxableIncome: ${testCase.expectedOldRegime.taxableIncome}, taxPayable: ${testCase.expectedOldRegime.taxPayable}}`);
        results.push(`   Actual Old: {taxableIncome: ${calculation.oldRegime.taxableIncome}, taxPayable: ${calculation.oldRegime.taxPayable}}`);
        results.push(`   Expected New: {taxableIncome: ${testCase.expectedNewRegime.taxableIncome}, taxPayable: ${testCase.expectedNewRegime.taxPayable}}`);
        results.push(`   Actual New: {taxableIncome: ${calculation.newRegime.taxableIncome}, taxPayable: ${calculation.newRegime.taxPayable}}`);
      }
    } catch (error) {
      failed++;
      results.push(`💥 ${testCase.name} - ERROR: ${error}`);
    }
  }

  return { passed, failed, details: results };
}

// Helper function to validate key calculation principles
export function validateTaxCalculationPrinciples(): string[] {
  const issues: string[] = [];

  // Test rebate order and zero tax scenarios
  const zeroTaxOld = calculateTax(
    { grossSalary: 550000, basicSalary: 250000, tdsDeducted: 0, section80CDeductions: 0, standardDeduction: 50000, allowances: 0, otherIncome: 0 },
    { additional80C: 0, homeLoanInterest: 0, employeeNpsContributions: 0, employerNpsContributions: 0, medicalInsurance: 0, section80D: 0, section80G: 0, employmentType: 'private' }
  );

  if (zeroTaxOld.oldRegime.taxPayable !== 0) {
    issues.push(`Old regime should result in zero tax for ₹5L taxable income, got ₹${zeroTaxOld.oldRegime.taxPayable}`);
  }

  const zeroTaxNew = calculateTax(
    { grossSalary: 750000, basicSalary: 350000, tdsDeducted: 0, section80CDeductions: 0, standardDeduction: 50000, allowances: 0, otherIncome: 0 },
    { additional80C: 0, homeLoanInterest: 0, employeeNpsContributions: 0, employerNpsContributions: 0, medicalInsurance: 0, section80D: 0, section80G: 0, employmentType: 'private' }
  );

  if (zeroTaxNew.newRegime.taxPayable !== 0) {
    issues.push(`New regime should result in zero tax for ₹7L taxable income, got ₹${zeroTaxNew.newRegime.taxPayable}`);
  }

  // Test marginal relief
  const marginalReliefTest = calculateTax(
    { grossSalary: 800000, basicSalary: 400000, tdsDeducted: 0, section80CDeductions: 0, standardDeduction: 50000, allowances: 0, otherIncome: 0 },
    { additional80C: 0, homeLoanInterest: 0, employeeNpsContributions: 0, employerNpsContributions: 0, medicalInsurance: 0, section80D: 0, section80G: 0, employmentType: 'private' }
  );

  // At ₹7.5L taxable income, new regime with marginal relief should be ₹50,000
  // Tax is capped at excess income above ₹7L (₹50,000)
  if (marginalReliefTest.newRegime.taxPayable !== 50000) {
    issues.push(`New regime marginal relief failed: expected ₹50,000 for ₹7.5L income, got ₹${marginalReliefTest.newRegime.taxPayable}`);
  }

  return issues;
}

// Development testing function - run in browser console
export function runAllTaxTests(): void {
  console.log('🧮 Running Comprehensive Tax Calculation Tests...\n');
  
  // Run validation tests
  console.log('📋 Validating Tax Calculation Principles...');
  const validationIssues = validateTaxCalculationPrinciples();
  
  if (validationIssues.length === 0) {
    console.log('✅ All tax calculation principles validated successfully!\n');
  } else {
    console.log('❌ Tax calculation validation issues found:');
    validationIssues.forEach(issue => console.log(`   ${issue}`));
    console.log('');
  }
  
  // Run comprehensive test cases
  console.log('🔬 Running Comprehensive Test Cases...');
  const testResults = runTaxCalculationTests();
  
  console.log(`📊 Test Results: ${testResults.passed} passed, ${testResults.failed} failed\n`);
  testResults.details.forEach(detail => console.log(detail));
  
  // Summary
  if (testResults.failed === 0 && validationIssues.length === 0) {
    console.log('\n🎉 All tests PASSED! Tax calculation mathematical errors have been fixed successfully.');
  } else {
    console.log('\n⚠️  Some tests FAILED. Mathematical fixes need further adjustment.');
  }
}
