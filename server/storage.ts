import { type ExtractedData, type AdditionalInputs, type TaxCalculation } from "@shared/schema";
import { randomUUID } from "crypto";

// Storage interface for tax calculation data
export interface IStorage {
  // For future features like saving calculations, user sessions, etc.
  // Currently using client-side state management
}

export class MemStorage implements IStorage {
  constructor() {
    // Future implementation for data persistence
  }
}

export const storage = new MemStorage();
