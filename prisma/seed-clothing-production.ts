/**
 * Production-ready seed file for Clothing Product Type
 * 
 * This file now uses the modular structure from seed-clothing-prod folder.
 * The code has been broken down into smaller, maintainable modules:
 * 
 * - types.ts: Type definitions
 * - attribute-values.ts: All attribute value constants
 * - categories.ts: Category hierarchy definitions
 * - category-mappings.ts: Category attribute mappings and size resolution
 * - attribute-definitions.ts: Attribute definition creation logic
 * - main.ts: Main seed orchestration
 * 
 * Run with: npx tsx prisma/seed-clothing-production.ts
 * 
 * Note: This file now simply imports and runs the main seed function for backward compatibility.
 */

// Import and run the main seed function from the modular structure
import './seed-clothing-prod/main';
