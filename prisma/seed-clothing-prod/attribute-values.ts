/**
 * Attribute value definitions for clothing seed data
 */

import type { AttributeValueDef } from './types';

// Color definitions with hex codes
export const COLOR_VALUES: AttributeValueDef[] = [
  { value: 'Black', displayName: 'Black', hexCode: '#000000' },
  { value: 'White', displayName: 'White', hexCode: '#FFFFFF' },
  { value: 'Navy', displayName: 'Navy Blue', hexCode: '#000080' },
  { value: 'Blue', displayName: 'Blue', hexCode: '#0000FF' },
  { value: 'Light Blue', displayName: 'Light Blue', hexCode: '#ADD8E6' },
  { value: 'Red', displayName: 'Red', hexCode: '#FF0000' },
  { value: 'Maroon', displayName: 'Maroon', hexCode: '#800000' },
  { value: 'Pink', displayName: 'Pink', hexCode: '#FFC0CB' },
  { value: 'Rose', displayName: 'Rose', hexCode: '#FF007F' },
  { value: 'Green', displayName: 'Green', hexCode: '#008000' },
  { value: 'Olive', displayName: 'Olive Green', hexCode: '#808000' },
  { value: 'Yellow', displayName: 'Yellow', hexCode: '#FFFF00' },
  { value: 'Orange', displayName: 'Orange', hexCode: '#FFA500' },
  { value: 'Purple', displayName: 'Purple', hexCode: '#800080' },
  { value: 'Lavender', displayName: 'Lavender', hexCode: '#E6E6FA' },
  { value: 'Brown', displayName: 'Brown', hexCode: '#A52A2A' },
  { value: 'Beige', displayName: 'Beige', hexCode: '#F5F5DC' },
  { value: 'Cream', displayName: 'Cream', hexCode: '#FFFDD0' },
  { value: 'Gray', displayName: 'Gray', hexCode: '#808080' },
  { value: 'Silver', displayName: 'Silver', hexCode: '#C0C0C0' },
  { value: 'Gold', displayName: 'Gold', hexCode: '#FFD700' },
  { value: 'Teal', displayName: 'Teal', hexCode: '#008080' },
  { value: 'Turquoise', displayName: 'Turquoise', hexCode: '#40E0D0' },
  { value: 'Coral', displayName: 'Coral', hexCode: '#FF7F50' },
  { value: 'Peach', displayName: 'Peach', hexCode: '#FFE5B4' },
  { value: 'Mint', displayName: 'Mint Green', hexCode: '#98FB98' },
  { value: 'Burgundy', displayName: 'Burgundy', hexCode: '#800020' },
  { value: 'Indigo', displayName: 'Indigo', hexCode: '#4B0082' },
  { value: 'Khaki', displayName: 'Khaki', hexCode: '#C3B091' },
  { value: 'Magenta', displayName: 'Magenta', hexCode: '#FF00FF' },
];

// Size values segmented by apparel, bottoms, and footwear
export const SIZE_ALPHA_VALUES: AttributeValueDef[] = [
  { value: 'XXS', displayName: 'Double Extra Small' },
  { value: 'XS', displayName: 'Extra Small' },
  { value: 'S', displayName: 'Small' },
  { value: 'M', displayName: 'Medium' },
  { value: 'L', displayName: 'Large' },
  { value: 'XL', displayName: 'Extra Large' },
  { value: 'XXL', displayName: 'Double Extra Large' },
  { value: 'XXXL', displayName: 'Triple Extra Large' },
];

export const SIZE_NUMERIC_VALUES: AttributeValueDef[] = [
  { value: '24', displayName: '24' },
  { value: '26', displayName: '26' },
  { value: '28', displayName: '28' },
  { value: '30', displayName: '30' },
  { value: '32', displayName: '32' },
  { value: '34', displayName: '34' },
  { value: '36', displayName: '36' },
  { value: '38', displayName: '38' },
  { value: '40', displayName: '40' },
  { value: '42', displayName: '42' },
  { value: '44', displayName: '44' },
  { value: '46', displayName: '46' },
];

export const SHOE_SIZE_VALUES: AttributeValueDef[] = [
  { value: '5', displayName: 'UK 5 / EU 38' },
  { value: '6', displayName: 'UK 6 / EU 39' },
  { value: '7', displayName: 'UK 7 / EU 40' },
  { value: '8', displayName: 'UK 8 / EU 41' },
  { value: '9', displayName: 'UK 9 / EU 42' },
  { value: '10', displayName: 'UK 10 / EU 43' },
  { value: '11', displayName: 'UK 11 / EU 44' },
  { value: '12', displayName: 'UK 12 / EU 45' },
];

// Material values
export const MATERIAL_VALUES: AttributeValueDef[] = [
  { value: 'Cotton', displayName: 'Cotton' },
  { value: 'Silk', displayName: 'Silk' },
  { value: 'Polyester', displayName: 'Polyester' },
  { value: 'Linen', displayName: 'Linen' },
  { value: 'Wool', displayName: 'Wool' },
  { value: 'Denim', displayName: 'Denim' },
  { value: 'Chiffon', displayName: 'Chiffon' },
  { value: 'Georgette', displayName: 'Georgette' },
  { value: 'Crepe', displayName: 'Crepe' },
  { value: 'Satin', displayName: 'Satin' },
  { value: 'Velvet', displayName: 'Velvet' },
  { value: 'Rayon', displayName: 'Rayon' },
  { value: 'Viscose', displayName: 'Viscose' },
  { value: 'Modal', displayName: 'Modal' },
  { value: 'Bamboo', displayName: 'Bamboo' },
  { value: 'Jersey', displayName: 'Jersey' },
  { value: 'Knit', displayName: 'Knit' },
  { value: 'Leather', displayName: 'Leather' },
  { value: 'Faux Leather', displayName: 'Faux Leather' },
  { value: 'Suede', displayName: 'Suede' },
];

// Pattern values
export const PATTERN_VALUES: AttributeValueDef[] = [
  { value: 'Solid', displayName: 'Solid' },
  { value: 'Striped', displayName: 'Striped' },
  { value: 'Polka Dot', displayName: 'Polka Dot' },
  { value: 'Floral', displayName: 'Floral' },
  { value: 'Geometric', displayName: 'Geometric' },
  { value: 'Abstract', displayName: 'Abstract' },
  { value: 'Paisley', displayName: 'Paisley' },
  { value: 'Chevron', displayName: 'Chevron' },
  { value: 'Plaid', displayName: 'Plaid' },
  { value: 'Checked', displayName: 'Checked' },
  { value: 'Printed', displayName: 'Printed' },
  { value: 'Embroidered', displayName: 'Embroidered' },
  { value: 'Sequined', displayName: 'Sequined' },
  { value: 'Tie-Dye', displayName: 'Tie-Dye' },
  { value: 'Animal Print', displayName: 'Animal Print' },
];

// Fit values
export const FIT_VALUES: AttributeValueDef[] = [
  { value: 'Regular Fit', displayName: 'Regular Fit' },
  { value: 'Slim Fit', displayName: 'Slim Fit' },
  { value: 'Loose Fit', displayName: 'Loose Fit' },
  { value: 'Oversized', displayName: 'Oversized' },
  { value: 'Fitted', displayName: 'Fitted' },
  { value: 'Relaxed Fit', displayName: 'Relaxed Fit' },
  { value: 'Skinny Fit', displayName: 'Skinny Fit' },
  { value: 'Straight Fit', displayName: 'Straight Fit' },
  { value: 'Tapered Fit', displayName: 'Tapered Fit' },
];

// Sleeve length values
export const SLEEVE_LENGTH_VALUES: AttributeValueDef[] = [
  { value: 'Sleeveless', displayName: 'Sleeveless' },
  { value: 'Cap Sleeves', displayName: 'Cap Sleeves' },
  { value: 'Short Sleeves', displayName: 'Short Sleeves' },
  { value: 'Three-Quarter Sleeves', displayName: 'Three-Quarter Sleeves' },
  { value: 'Long Sleeves', displayName: 'Long Sleeves' },
  { value: 'Full Sleeves', displayName: 'Full Sleeves' },
];

// Neck type values
export const NECK_TYPE_VALUES: AttributeValueDef[] = [
  { value: 'Round Neck', displayName: 'Round Neck' },
  { value: 'V-Neck', displayName: 'V-Neck' },
  { value: 'Collar', displayName: 'Collar' },
  { value: 'Hood', displayName: 'Hood' },
  { value: 'High Neck', displayName: 'High Neck' },
  { value: 'Boat Neck', displayName: 'Boat Neck' },
  { value: 'Off Shoulder', displayName: 'Off Shoulder' },
  { value: 'Cowl Neck', displayName: 'Cowl Neck' },
  { value: 'Mandarin Collar', displayName: 'Mandarin Collar' },
];

// Length values (for dresses, kurtas, etc.)
export const LENGTH_VALUES: AttributeValueDef[] = [
  { value: 'Knee Length', displayName: 'Knee Length' },
  { value: 'Above Knee', displayName: 'Above Knee' },
  { value: 'Below Knee', displayName: 'Below Knee' },
  { value: 'Ankle Length', displayName: 'Ankle Length' },
  { value: 'Floor Length', displayName: 'Floor Length' },
  { value: 'Mid Length', displayName: 'Mid Length' },
  { value: 'Short', displayName: 'Short' },
  { value: 'Long', displayName: 'Long' },
];

// Waist type values
export const WAIST_TYPE_VALUES: AttributeValueDef[] = [
  { value: 'High Waist', displayName: 'High Waist' },
  { value: 'Mid Waist', displayName: 'Mid Waist' },
  { value: 'Low Waist', displayName: 'Low Waist' },
  { value: 'Elastic Waist', displayName: 'Elastic Waist' },
  { value: 'Drawstring Waist', displayName: 'Drawstring Waist' },
];

// Print technique values
export const PRINT_VALUES: AttributeValueDef[] = [
  { value: 'Digital Print', displayName: 'Digital Print' },
  { value: 'Screen Print', displayName: 'Screen Print' },
  { value: 'Block Print', displayName: 'Block Print' },
  { value: 'Dye Sublimation', displayName: 'Dye Sublimation' },
  { value: 'Heat Transfer', displayName: 'Heat Transfer' },
  { value: 'Vinyl Print', displayName: 'Vinyl Print' },
  { value: 'Embroidery', displayName: 'Embroidery' },
  { value: 'No Print', displayName: 'No Print' },
];

