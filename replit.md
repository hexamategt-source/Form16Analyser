# Form 16 Tax Assistant: Refund and Regime Optimizer

## Overview

This is a web application that helps individuals upload and interpret Form 16 documents to compare old and new tax regimes, identify optimal tax strategies, and calculate potential refunds or additional payments. The application features file upload capabilities, OCR/PDF text extraction, financial data parsing, tax calculations for both regimes, and visual dashboards for comparison and recommendations.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript for type safety and component-based architecture
- **Styling**: Tailwind CSS with shadcn/ui component library for consistent, accessible UI components
- **State Management**: React hooks (useState) for local component state, with props for data flow between components
- **Routing**: Wouter for lightweight client-side routing
- **Data Fetching**: TanStack React Query for server state management and caching
- **Build Tool**: Vite for fast development and optimized production builds

### Backend Architecture
- **Runtime**: Node.js with Express.js framework for RESTful API endpoints
- **Language**: TypeScript with ES modules for type safety and modern JavaScript features
- **Development Server**: Custom Vite middleware integration for hot module replacement
- **Storage Interface**: Modular storage abstraction (currently in-memory, designed for future database integration)

### File Processing & Data Extraction
- **PDF Processing**: PDF.js for extracting text content from PDF documents
- **OCR**: Tesseract.js for optical character recognition on image files
- **Data Parsing**: Custom regex-based parsing to extract financial data from Form 16 text
- **File Upload**: Browser File API with drag-and-drop support and file type validation

### Tax Calculation Engine
- **Regime Comparison**: Separate calculation logic for old regime (with deductions) vs new regime (simplified slabs)
- **Tax Slabs**: Hardcoded Indian tax brackets for FY 2023-24 with progressive tax calculation
- **Deduction Handling**: Support for Section 80C, home loan interest, NPS, medical insurance, and other standard deductions
- **Optimization Logic**: Automatic recommendation engine to suggest the better tax regime based on calculated liability

### Data Visualization
- **Charts**: Chart.js integration for tax comparison bar charts and deduction breakdown visualizations
- **Dashboard**: Interactive cards showing income breakdown, tax liability comparison, and refund/payment status
- **Progress Tracking**: Step-by-step wizard interface with visual progress indicators

### Schema & Validation
- **Type Safety**: Zod schemas for runtime validation of extracted data, additional inputs, and tax calculations
- **Shared Types**: Common TypeScript interfaces between frontend and backend in shared directory
- **Data Flow**: Structured data transformation from raw text to validated financial objects

## External Dependencies

### Core Libraries
- **React Ecosystem**: React 18, React DOM, React Router (Wouter)
- **UI Framework**: Radix UI primitives with shadcn/ui component layer
- **Styling**: Tailwind CSS with PostCSS and Autoprefixer
- **State Management**: TanStack React Query for server state
- **Forms**: React Hook Form with Hookform Resolvers for form validation

### File Processing
- **PDF Handling**: PDF.js for client-side PDF text extraction
- **OCR**: Tesseract.js for image-to-text conversion
- **File Utilities**: Browser native File API for upload handling

### Database & ORM
- **Database**: PostgreSQL (configured via Drizzle but not actively used in current implementation)
- **ORM**: Drizzle ORM with Neon Database serverless driver for future data persistence
- **Migration**: Drizzle Kit for database schema management

### Development Tools
- **Build System**: Vite with React plugin and TypeScript support
- **Development**: Replit-specific plugins for error overlay and development banner
- **Type Checking**: TypeScript compiler with strict mode enabled
- **Code Quality**: ESLint configuration (implied by TypeScript setup)

### Visualization
- **Charts**: Chart.js for creating interactive tax comparison and breakdown charts
- **Icons**: Lucide React for consistent iconography
- **Date Handling**: date-fns for date manipulation and formatting

### Styling & Theming
- **CSS Framework**: Tailwind CSS with custom design tokens
- **Component Variants**: Class Variance Authority for component styling patterns
- **Utilities**: clsx and tailwind-merge for conditional class handling