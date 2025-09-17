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
  
  const totalDeductions = 
    extractedData.standardDeduction +
    total80C +
    additionalInputs.homeLoanInterest +
    Math.min(additionalInputs.npsContributions, 50000) + // 80CCD(1B) limit
    additionalInputs.medicalInsurance +
    additionalInputs.section80D +
    additionalInputs.section80G;

  const taxableIncome = Math.max(0, totalIncome - totalDeductions);
  const taxPayable = calculateTaxFromSlabs(taxableIncome, OLD_REGIME_SLABS);
  
  // Add 4% cess
  const totalTax = Math.round(taxPayable + (taxPayable * 0.04));
  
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
  const totalIncome = extractedData.grossSalary + extractedData.otherIncome - extractedData.allowances;
  
  // New regime has limited deductions
  const standardDeduction = 50000; // Standard deduction available in new regime
  const employerNPS = Math.min(additionalInputs.npsContributions, 50000); // Only employer NPS contribution
  
  const taxableIncome = Math.max(0, totalIncome - standardDeduction - employerNPS);
  const taxPayable = calculateTaxFromSlabs(taxableIncome, NEW_REGIME_SLABS);
  
  // Add 4% cess
  const totalTax = Math.round(taxPayable + (taxPayable * 0.04));
  
  const afterTDS = totalTax - extractedData.tdsDeducted;
  
  return {
    taxableIncome,
    taxPayable: totalTax,
    afterTDS,
    isRefund: afterTDS < 0,
  };
}

export function calculateTax(extractedData: ExtractedData, additionalInputs: AdditionalInputs): TaxCalculation {
  const oldRegime = calculateOldRegimeTax(extractedData, additionalInputs);
  const newRegime = calculateNewRegimeTax(extractedData, additionalInputs);
  
  const recommendedRegime = oldRegime.taxPayable <= newRegime.taxPayable ? 'old' : 'new';
  const savings = Math.abs(oldRegime.taxPayable - newRegime.taxPayable);
  
  return {
    oldRegime,
    newRegime,
    recommendedRegime,
    savings,
  };
}

export function getTaxSavingTips(extractedData: ExtractedData, additionalInputs: AdditionalInputs): string[] {
  const tips: string[] = [];
  
  const current80C = extractedData.section80CDeductions + additionalInputs.additional80C;
  if (current80C < 150000) {
    tips.push(`Consider maximizing your 80C investments. You can invest ₹${(150000 - current80C).toLocaleString()} more.`);
  }
  
  if (additionalInputs.npsContributions < 50000) {
    tips.push(`NPS contributions can provide additional deduction of ₹${(50000 - additionalInputs.npsContributions).toLocaleString()} under Section 80CCD(1B).`);
  }
  
  if (additionalInputs.medicalInsurance === 0) {
    tips.push('Health insurance premiums qualify for Section 80D deductions up to ₹25,000.');
  }
  
  if (additionalInputs.homeLoanInterest === 0) {
    tips.push('Home loan interest can be claimed as deduction under Section 24(b) up to ₹2,00,000.');
  }
  
  return tips;
}
