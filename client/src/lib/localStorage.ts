import type { ExtractedData, AdditionalInputs, TaxCalculation } from '@shared/schema';

export interface SavedSession {
  id: string;
  name: string;
  timestamp: string;
  extractedData: ExtractedData;
  additionalInputs: AdditionalInputs;
  taxCalculation?: TaxCalculation;
}

const STORAGE_KEY = 'tax-calculator-sessions';
const MAX_SESSIONS = 10; // Limit to prevent storage bloat

// Helper function to generate unique ID
function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Helper function to format timestamp
function formatTimestamp(): string {
  return new Date().toISOString();
}

// Get all saved sessions
export function getSavedSessions(): SavedSession[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];
    
    const sessions = JSON.parse(stored);
    return Array.isArray(sessions) ? sessions : [];
  } catch (error) {
    console.error('Error loading saved sessions:', error);
    return [];
  }
}

// Save a new session
export function saveSession(
  name: string,
  extractedData: ExtractedData,
  additionalInputs: AdditionalInputs,
  taxCalculation?: TaxCalculation
): string {
  try {
    const sessions = getSavedSessions();
    
    const newSession: SavedSession = {
      id: generateId(),
      name: name.trim() || `Session ${new Date().toLocaleDateString()}`,
      timestamp: formatTimestamp(),
      extractedData,
      additionalInputs,
      taxCalculation
    };

    // Add new session at the beginning
    sessions.unshift(newSession);

    // Keep only the most recent sessions
    const trimmedSessions = sessions.slice(0, MAX_SESSIONS);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmedSessions));
    return newSession.id;
  } catch (error) {
    console.error('Error saving session:', error);
    throw new Error('Failed to save session. Storage may be full.');
  }
}

// Load a specific session
export function loadSession(id: string): SavedSession | null {
  try {
    const sessions = getSavedSessions();
    return sessions.find(session => session.id === id) || null;
  } catch (error) {
    console.error('Error loading session:', error);
    return null;
  }
}

// Delete a session
export function deleteSession(id: string): boolean {
  try {
    const sessions = getSavedSessions();
    const filteredSessions = sessions.filter(session => session.id !== id);
    
    if (filteredSessions.length === sessions.length) {
      return false; // Session not found
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(filteredSessions));
    return true;
  } catch (error) {
    console.error('Error deleting session:', error);
    return false;
  }
}

// Update an existing session
export function updateSession(
  id: string,
  extractedData: ExtractedData,
  additionalInputs: AdditionalInputs,
  taxCalculation?: TaxCalculation
): boolean {
  try {
    const sessions = getSavedSessions();
    const sessionIndex = sessions.findIndex(session => session.id === id);
    
    if (sessionIndex === -1) return false;

    sessions[sessionIndex] = {
      ...sessions[sessionIndex],
      extractedData,
      additionalInputs,
      taxCalculation,
      timestamp: formatTimestamp()
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
    return true;
  } catch (error) {
    console.error('Error updating session:', error);
    return false;
  }
}

// Clear all sessions
export function clearAllSessions(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error('Error clearing sessions:', error);
  }
}

// Auto-save current session (debounced)
let autoSaveTimeout: ReturnType<typeof setTimeout> | null = null;

export function autoSaveSession(
  extractedData: ExtractedData,
  additionalInputs: AdditionalInputs,
  taxCalculation?: TaxCalculation
): void {
  if (autoSaveTimeout) {
    clearTimeout(autoSaveTimeout);
  }

  autoSaveTimeout = setTimeout(() => {
    try {
      const sessions = getSavedSessions();
      const autoSaveSession = sessions.find(s => s.name.startsWith('Auto-save'));
      
      if (autoSaveSession) {
        updateSession(autoSaveSession.id, extractedData, additionalInputs, taxCalculation);
      } else {
        saveSession('Auto-save', extractedData, additionalInputs, taxCalculation);
      }
    } catch (error) {
      console.error('Auto-save failed:', error);
    }
  }, 2000); // Auto-save after 2 seconds of inactivity
}

// Get storage usage information
export function getStorageInfo(): { used: number; available: number; percentage: number } {
  try {
    const sessions = getSavedSessions();
    const used = JSON.stringify(sessions).length;
    const available = 1024 * 1024; // Assume 1MB available for localStorage
    const percentage = Math.round((used / available) * 100);

    return { used, available, percentage };
  } catch (error) {
    return { used: 0, available: 1024 * 1024, percentage: 0 };
  }
}

// Export sessions as JSON
export function exportSessions(): string {
  const sessions = getSavedSessions();
  return JSON.stringify(sessions, null, 2);
}

// Import sessions from JSON
export function importSessions(jsonData: string): boolean {
  try {
    const importedSessions = JSON.parse(jsonData);
    
    if (!Array.isArray(importedSessions)) {
      throw new Error('Invalid format: Expected array of sessions');
    }

    // Validate session structure
    const validSessions = importedSessions.filter(session => 
      session.id && 
      session.name && 
      session.timestamp && 
      session.extractedData && 
      session.additionalInputs
    );

    if (validSessions.length === 0) {
      throw new Error('No valid sessions found in import data');
    }

    // Merge with existing sessions (avoid duplicates)
    const existingSessions = getSavedSessions();
    const existingIds = new Set(existingSessions.map(s => s.id));
    
    const newSessions = validSessions.filter(s => !existingIds.has(s.id));
    const mergedSessions = [...existingSessions, ...newSessions].slice(0, MAX_SESSIONS);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(mergedSessions));
    return true;
  } catch (error) {
    console.error('Error importing sessions:', error);
    return false;
  }
}