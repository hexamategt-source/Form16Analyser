import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { runAllTaxTests } from "./lib/taxCalculation";

// Expose test function globally for development testing
(window as any).runAllTaxTests = runAllTaxTests;

// Tests available via console: Call runAllTaxTests() to validate tax calculations

createRoot(document.getElementById("root")!).render(<App />);
