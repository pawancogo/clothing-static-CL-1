/**
 * Simple sheet error checker
 */

import { fetchSheetData, fetchSheetTab, normalizeRow } from './sheets';
import {
  SettingsSchema,
  UISchema,
  CollectionsSchema,
  ProductsSchema,
  PromotionsSchema,
  TestimonialsSchema,
  parseSheetData,
} from './parser';

export interface SheetError {
  sheetName: string;
  error: string;
}

export interface SheetErrorSummary {
  hasErrors: boolean;
  errors: SheetError[];
  totalSheets: number;
  errorCount: number;
}

/**
 * Check for errors in all sheets
 */
export async function checkSheetErrors(): Promise<SheetErrorSummary> {
  const errors: SheetError[] = [];
  let totalSheets = 0;

  try {
    const sheetData = await fetchSheetData();
    totalSheets = 1; // settings + ui + collections + products + promotions + testimonials

    // Check Settings
    try {
      parseSheetData(sheetData.settings, SettingsSchema, 'settings');
    } catch (error) {
      errors.push({
        sheetName: 'settings',
        error: error instanceof Error ? error.message : String(error),
      });
    }

    // Check UI
    try {
      parseSheetData(sheetData.ui, UISchema, 'ui');
    } catch (error) {
      errors.push({
        sheetName: 'ui',
        error: error instanceof Error ? error.message : String(error),
      });
    }

    // Check Collections
    try {
      parseSheetData(sheetData.collections, CollectionsSchema, 'collections');
      totalSheets += 1;
    } catch (error) {
      errors.push({
        sheetName: 'collections',
        error: error instanceof Error ? error.message : String(error),
      });
    }

    // Check Products
    for (const [collectionSlug, products] of Object.entries(sheetData.products)) {
      totalSheets += 1;
      try {
        parseSheetData(products, ProductsSchema, `products_${collectionSlug}`);
      } catch (error) {
        errors.push({
          sheetName: `products_${collectionSlug}`,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }

    // Check Promotions
    try {
      parseSheetData(sheetData.promotions, PromotionsSchema, 'promotions');
      totalSheets += 1;
    } catch (error) {
      errors.push({
        sheetName: 'promotions',
        error: error instanceof Error ? error.message : String(error),
      });
    }

    // Check Testimonials - fetch directly to catch validation errors
    try {
      const sheetId = process.env.SHEET_ID;
      if (!sheetId) {
        throw new Error('SHEET_ID environment variable is required');
      }
      const testimonialsData = await fetchSheetTab(sheetId, 'testimonials');
      parseSheetData(
        testimonialsData.map((row: any) => normalizeRow(row as Record<string, string>)),
        TestimonialsSchema,
        'testimonials'
      );
      totalSheets += 1;
    } catch (error) {
      errors.push({
        sheetName: 'testimonials',
        error: error instanceof Error ? error.message : String(error),
      });
    }

  } catch (error) {
    errors.push({
      sheetName: 'General',
      error: error instanceof Error ? error.message : String(error),
    });
  }

  return {
    hasErrors: errors.length > 0,
    errors,
    totalSheets,
    errorCount: errors.length,
  };
}

