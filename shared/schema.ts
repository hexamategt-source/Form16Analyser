import { z } from "zod";

export const extractedDataSchema = z.object({
  grossSalary: z.number().min(0),
  basicSalary: z.number().min(0).default(0), // For NPS calculations
  tdsDeducted: z.number().min(0),
  section80CDeductions: z.number().min(0),
  standardDeduction: z.number().min(0),
  allowances: z.number().min(0).default(0),
  otherIncome: z.number().min(0).default(0),
});

export const additionalInputsSchema = z.object({
  additional80C: z.number().min(0).default(0),
  homeLoanInterest: z.number().min(0).default(0),
  employeeNpsContributions: z.number().min(0).default(0), // Employee NPS 80CCD(1B)
  employerNpsContributions: z.number().min(0).default(0), // Employer NPS 80CCD(2)
  employmentType: z.enum(['private', 'government']).default('private'), // For NPS cap calculation
  medicalInsurance: z.number().min(0).default(0),
  section80D: z.number().min(0).default(0),
  section80G: z.number().min(0).default(0),
});

export const taxCalculationSchema = z.object({
  oldRegime: z.object({
    taxableIncome: z.number(),
    taxPayable: z.number(),
    afterTDS: z.number(),
    isRefund: z.boolean(),
  }),
  newRegime: z.object({
    taxableIncome: z.number(),
    taxPayable: z.number(),
    afterTDS: z.number(),
    isRefund: z.boolean(),
  }),
  recommendedRegime: z.enum(['old', 'new']),
  savings: z.number(),
});

export type ExtractedData = z.infer<typeof extractedDataSchema>;
export type AdditionalInputs = z.infer<typeof additionalInputsSchema>;
export type TaxCalculation = z.infer<typeof taxCalculationSchema>;
