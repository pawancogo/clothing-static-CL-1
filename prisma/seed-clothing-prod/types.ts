/**
 * Type definitions for clothing seed data
 */

export interface CategoryDef {
  name: string;
  slug: string;
  description: string;
  order?: number;
  children?: CategoryDef[];
}

export interface AttributeValueDef {
  value: string;
  displayName: string;
  hexCode?: string;
}

