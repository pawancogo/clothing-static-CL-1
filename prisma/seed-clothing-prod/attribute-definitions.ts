/**
 * Attribute definitions creation logic
 */

import { PrismaClient } from '@prisma/client';
import {
  COLOR_VALUES,
  SIZE_ALPHA_VALUES,
  SIZE_NUMERIC_VALUES,
  SHOE_SIZE_VALUES,
  MATERIAL_VALUES,
  PATTERN_VALUES,
  FIT_VALUES,
  SLEEVE_LENGTH_VALUES,
  NECK_TYPE_VALUES,
  LENGTH_VALUES,
  WAIST_TYPE_VALUES,
  PRINT_VALUES,
} from './attribute-values';

export async function createAttributeDefinitions(
  prisma: PrismaClient,
  clothingProductTypeId: string
) {
  console.log('Step 3/5: Creating attribute definitions...');
  
  const attributeDefs = {
    // Variant-level attributes
    color: await prisma.attributeDefinition.upsert({
      where: { key: 'color' },
      update: {
        name: 'Color',
        type: 'SELECT',
        scope: 'VARIANT',
        productTypeId: clothingProductTypeId,
        widgetType: 'multiselect',
        isMultiValued: true,
        isVariant: true,
        isRequired: true,
        isFilterable: true,
        isSearchable: true,
        order: 1,
        description: 'Product color (supports name or hex code)',
      },
      create: {
        key: 'color',
        name: 'Color',
        type: 'SELECT',
        scope: 'VARIANT',
        productTypeId: clothingProductTypeId,
        widgetType: 'multiselect',
        isMultiValued: true,
        isVariant: true,
        isRequired: true,
        isFilterable: true,
        isSearchable: true,
        order: 1,
        description: 'Product color (supports name or hex code)',
      },
    }),

    sizeAlpha: await prisma.attributeDefinition.upsert({
      where: { key: 'size_alpha' },
      update: {
        name: 'Apparel Size (Alpha)',
        type: 'SELECT',
        scope: 'VARIANT',
        productTypeId: clothingProductTypeId,
        widgetType: 'select',
        isMultiValued: false,
        isVariant: true,
        isRequired: true,
        isFilterable: true,
        isSearchable: false,
        order: 2,
        description: 'Alpha sizing for tops/dresses (XS-XXXL)',
      },
      create: {
        key: 'size_alpha',
        name: 'Apparel Size (Alpha)',
        type: 'SELECT',
        scope: 'VARIANT',
        productTypeId: clothingProductTypeId,
        widgetType: 'select',
        isMultiValued: false,
        isVariant: true,
        isRequired: true,
        isFilterable: true,
        isSearchable: false,
        order: 2,
        description: 'Alpha sizing for tops/dresses (XS-XXXL)',
      },
    }),

    sizeNumeric: await prisma.attributeDefinition.upsert({
      where: { key: 'size_numeric' },
      update: {
        name: 'Bottom Size (Numeric)',
        type: 'SELECT',
        scope: 'VARIANT',
        productTypeId: clothingProductTypeId,
        widgetType: 'select',
        isMultiValued: false,
        isVariant: true,
        isRequired: true,
        isFilterable: true,
        isSearchable: false,
        order: 3,
        description: 'Numeric sizes for bottoms/denim (24-46)',
      },
      create: {
        key: 'size_numeric',
        name: 'Bottom Size (Numeric)',
        type: 'SELECT',
        scope: 'VARIANT',
        productTypeId: clothingProductTypeId,
        widgetType: 'select',
        isMultiValued: false,
        isVariant: true,
        isRequired: true,
        isFilterable: true,
        isSearchable: false,
        order: 3,
        description: 'Numeric sizes for bottoms/denim (24-46)',
      },
    }),

    shoeSize: await prisma.attributeDefinition.upsert({
      where: { key: 'shoe_size_uk' },
      update: {
        name: 'Shoe Size (UK/EU)',
        type: 'SELECT',
        scope: 'VARIANT',
        productTypeId: clothingProductTypeId,
        widgetType: 'select',
        isMultiValued: false,
        isVariant: true,
        isRequired: true,
        isFilterable: true,
        isSearchable: false,
        order: 4,
        description: 'Footwear sizes with UK/EU mapping',
      },
      create: {
        key: 'shoe_size_uk',
        name: 'Shoe Size (UK/EU)',
        type: 'SELECT',
        scope: 'VARIANT',
        productTypeId: clothingProductTypeId,
        widgetType: 'select',
        isMultiValued: false,
        isVariant: true,
        isRequired: true,
        isFilterable: true,
        isSearchable: false,
        order: 4,
        description: 'Footwear sizes with UK/EU mapping',
      },
    }),

    print: await prisma.attributeDefinition.upsert({
      where: { key: 'print' },
      update: {
        name: 'Print',
        type: 'SELECT',
        scope: 'VARIANT',
        productTypeId: clothingProductTypeId,
        widgetType: 'select',
        isMultiValued: false,
        isVariant: true,
        isRequired: false,
        isFilterable: true,
        isSearchable: true,
        order: 3,
        description: 'Print technique (e.g., Digital Print, Screen Print, Block Print)',
      },
      create: {
        key: 'print',
        name: 'Print',
        type: 'SELECT',
        scope: 'VARIANT',
        productTypeId: clothingProductTypeId,
        widgetType: 'select',
        isMultiValued: false,
        isVariant: true,
        isRequired: false,
        isFilterable: true,
        isSearchable: true,
        order: 3,
        description: 'Print technique (e.g., Digital Print, Screen Print, Block Print)',
      },
    }),

    // Product-level attributes
    material: await prisma.attributeDefinition.upsert({
      where: { key: 'material' },
      update: {
        name: 'Material',
        type: 'SELECT',
        scope: 'PRODUCT',
        productTypeId: clothingProductTypeId,
        widgetType: 'multiselect',
        isMultiValued: true,
        isVariant: false,
        isRequired: false,
        isFilterable: true,
        isSearchable: true,
        order: 3,
        description: 'Fabric material',
      },
      create: {
        key: 'material',
        name: 'Material',
        type: 'SELECT',
        scope: 'PRODUCT',
        productTypeId: clothingProductTypeId,
        widgetType: 'multiselect',
        isMultiValued: true,
        isVariant: false,
        isRequired: false,
        isFilterable: true,
        isSearchable: true,
        order: 3,
        description: 'Fabric material',
      },
    }),

    pattern: await prisma.attributeDefinition.upsert({
      where: { key: 'pattern' },
      update: {
        name: 'Pattern',
        type: 'SELECT',
        scope: 'PRODUCT',
        productTypeId: clothingProductTypeId,
        widgetType: 'multiselect',
        isMultiValued: true,
        isVariant: false,
        isRequired: false,
        isFilterable: true,
        isSearchable: true,
        order: 4,
        description: 'Pattern type',
      },
      create: {
        key: 'pattern',
        name: 'Pattern',
        type: 'SELECT',
        scope: 'PRODUCT',
        productTypeId: clothingProductTypeId,
        widgetType: 'multiselect',
        isMultiValued: true,
        isVariant: false,
        isRequired: false,
        isFilterable: true,
        isSearchable: true,
        order: 4,
        description: 'Pattern type',
      },
    }),

    fit: await prisma.attributeDefinition.upsert({
      where: { key: 'fit' },
      update: {
        name: 'Fit',
        type: 'SELECT',
        scope: 'PRODUCT',
        productTypeId: clothingProductTypeId,
        widgetType: 'select',
        isMultiValued: false,
        isVariant: false,
        isRequired: false,
        isFilterable: true,
        isSearchable: false,
        order: 5,
        description: 'Fit type',
      },
      create: {
        key: 'fit',
        name: 'Fit',
        type: 'SELECT',
        scope: 'PRODUCT',
        productTypeId: clothingProductTypeId,
        widgetType: 'select',
        isMultiValued: false,
        isVariant: false,
        isRequired: false,
        isFilterable: true,
        isSearchable: false,
        order: 5,
        description: 'Fit type',
      },
    }),

    sleeveLength: await prisma.attributeDefinition.upsert({
      where: { key: 'sleeve_length' },
      update: {
        name: 'Sleeve Length',
        type: 'SELECT',
        scope: 'PRODUCT',
        productTypeId: clothingProductTypeId,
        widgetType: 'select',
        isMultiValued: false,
        isVariant: false,
        isRequired: false,
        isFilterable: true,
        isSearchable: false,
        order: 6,
        description: 'Sleeve length',
      },
      create: {
        key: 'sleeve_length',
        name: 'Sleeve Length',
        type: 'SELECT',
        scope: 'PRODUCT',
        productTypeId: clothingProductTypeId,
        widgetType: 'select',
        isMultiValued: false,
        isVariant: false,
        isRequired: false,
        isFilterable: true,
        isSearchable: false,
        order: 6,
        description: 'Sleeve length',
      },
    }),

    neckType: await prisma.attributeDefinition.upsert({
      where: { key: 'neck_type' },
      update: {
        name: 'Neck Type',
        type: 'SELECT',
        scope: 'PRODUCT',
        productTypeId: clothingProductTypeId,
        widgetType: 'select',
        isMultiValued: false,
        isVariant: false,
        isRequired: false,
        isFilterable: true,
        isSearchable: false,
        order: 7,
        description: 'Neck type',
      },
      create: {
        key: 'neck_type',
        name: 'Neck Type',
        type: 'SELECT',
        scope: 'PRODUCT',
        productTypeId: clothingProductTypeId,
        widgetType: 'select',
        isMultiValued: false,
        isVariant: false,
        isRequired: false,
        isFilterable: true,
        isSearchable: false,
        order: 7,
        description: 'Neck type',
      },
    }),

    length: await prisma.attributeDefinition.upsert({
      where: { key: 'length' },
      update: {
        name: 'Length',
        type: 'SELECT',
        scope: 'PRODUCT',
        productTypeId: clothingProductTypeId,
        widgetType: 'select',
        isMultiValued: false,
        isVariant: false,
        isRequired: false,
        isFilterable: true,
        isSearchable: false,
        order: 8,
        description: 'Product length',
      },
      create: {
        key: 'length',
        name: 'Length',
        type: 'SELECT',
        scope: 'PRODUCT',
        productTypeId: clothingProductTypeId,
        widgetType: 'select',
        isMultiValued: false,
        isVariant: false,
        isRequired: false,
        isFilterable: true,
        isSearchable: false,
        order: 8,
        description: 'Product length',
      },
    }),

    waistType: await prisma.attributeDefinition.upsert({
      where: { key: 'waist_type' },
      update: {
        name: 'Waist Type',
        type: 'SELECT',
        scope: 'PRODUCT',
        productTypeId: clothingProductTypeId,
        widgetType: 'select',
        isMultiValued: false,
        isVariant: false,
        isRequired: false,
        isFilterable: true,
        isSearchable: false,
        order: 9,
        description: 'Waist type',
      },
      create: {
        key: 'waist_type',
        name: 'Waist Type',
        type: 'SELECT',
        scope: 'PRODUCT',
        productTypeId: clothingProductTypeId,
        widgetType: 'select',
        isMultiValued: false,
        isVariant: false,
        isRequired: false,
        isFilterable: true,
        isSearchable: false,
        order: 9,
        description: 'Waist type',
      },
    }),
  };

  return attributeDefs;
}

export async function createAttributeValues(
  prisma: PrismaClient,
  attributeDefs: Awaited<ReturnType<typeof createAttributeDefinitions>>
) {
  console.log('Step 4/5: Creating attribute values...');

  // Color values
  for (const color of COLOR_VALUES) {
    await prisma.attributeValue.upsert({
      where: {
        attributeDefinitionId_value: {
          attributeDefinitionId: attributeDefs.color.id,
          value: color.value,
        },
      },
      update: {
        displayName: `${color.displayName}|${color.hexCode}`,
        isActive: true,
      },
      create: {
        attributeDefinitionId: attributeDefs.color.id,
        value: color.value,
        displayName: `${color.displayName}|${color.hexCode}`,
        isActive: true,
      },
    });
  }

  // Size values
  console.log('   Creating size values (alpha XS-XXXL, numeric 24-46, footwear 5-12)...');
  for (let i = 0; i < SIZE_ALPHA_VALUES.length; i++) {
    await prisma.attributeValue.upsert({
      where: {
        attributeDefinitionId_value: {
          attributeDefinitionId: attributeDefs.sizeAlpha.id,
          value: SIZE_ALPHA_VALUES[i].value,
        },
      },
      update: {
        displayName: SIZE_ALPHA_VALUES[i].displayName,
        order: i,
        isActive: true,
      },
      create: {
        attributeDefinitionId: attributeDefs.sizeAlpha.id,
        value: SIZE_ALPHA_VALUES[i].value,
        displayName: SIZE_ALPHA_VALUES[i].displayName,
        order: i,
        isActive: true,
      },
    });
  }

  for (let i = 0; i < SIZE_NUMERIC_VALUES.length; i++) {
    await prisma.attributeValue.upsert({
      where: {
        attributeDefinitionId_value: {
          attributeDefinitionId: attributeDefs.sizeNumeric.id,
          value: SIZE_NUMERIC_VALUES[i].value,
        },
      },
      update: {
        displayName: SIZE_NUMERIC_VALUES[i].displayName,
        order: i,
        isActive: true,
      },
      create: {
        attributeDefinitionId: attributeDefs.sizeNumeric.id,
        value: SIZE_NUMERIC_VALUES[i].value,
        displayName: SIZE_NUMERIC_VALUES[i].displayName,
        order: i,
        isActive: true,
      },
    });
  }

  for (let i = 0; i < SHOE_SIZE_VALUES.length; i++) {
    await prisma.attributeValue.upsert({
      where: {
        attributeDefinitionId_value: {
          attributeDefinitionId: attributeDefs.shoeSize.id,
          value: SHOE_SIZE_VALUES[i].value,
        },
      },
      update: {
        displayName: SHOE_SIZE_VALUES[i].displayName,
        order: i,
        isActive: true,
      },
      create: {
        attributeDefinitionId: attributeDefs.shoeSize.id,
        value: SHOE_SIZE_VALUES[i].value,
        displayName: SHOE_SIZE_VALUES[i].displayName,
        order: i,
        isActive: true,
      },
    });
  }

  // Material values
  console.log('   Creating material values (Cotton, Silk, Polyester, Linen, etc.)...');
  for (let i = 0; i < MATERIAL_VALUES.length; i++) {
    await prisma.attributeValue.upsert({
      where: {
        attributeDefinitionId_value: {
          attributeDefinitionId: attributeDefs.material.id,
          value: MATERIAL_VALUES[i].value,
        },
      },
      update: {
        displayName: MATERIAL_VALUES[i].displayName,
        order: i,
        isActive: true,
      },
      create: {
        attributeDefinitionId: attributeDefs.material.id,
        value: MATERIAL_VALUES[i].value,
        displayName: MATERIAL_VALUES[i].displayName,
        order: i,
        isActive: true,
      },
    });
  }

  // Pattern values
  console.log('   Creating pattern values (Solid, Floral, Striped, Geometric, etc.)...');
  for (let i = 0; i < PATTERN_VALUES.length; i++) {
    await prisma.attributeValue.upsert({
      where: {
        attributeDefinitionId_value: {
          attributeDefinitionId: attributeDefs.pattern.id,
          value: PATTERN_VALUES[i].value,
        },
      },
      update: {
        displayName: PATTERN_VALUES[i].displayName,
        order: i,
        isActive: true,
      },
      create: {
        attributeDefinitionId: attributeDefs.pattern.id,
        value: PATTERN_VALUES[i].value,
        displayName: PATTERN_VALUES[i].displayName,
        order: i,
        isActive: true,
      },
    });
  }

  // Fit values
  for (let i = 0; i < FIT_VALUES.length; i++) {
    await prisma.attributeValue.upsert({
      where: {
        attributeDefinitionId_value: {
          attributeDefinitionId: attributeDefs.fit.id,
          value: FIT_VALUES[i].value,
        },
      },
      update: {
        displayName: FIT_VALUES[i].displayName,
        order: i,
        isActive: true,
      },
      create: {
        attributeDefinitionId: attributeDefs.fit.id,
        value: FIT_VALUES[i].value,
        displayName: FIT_VALUES[i].displayName,
        order: i,
        isActive: true,
      },
    });
  }

  // Sleeve length values
  for (let i = 0; i < SLEEVE_LENGTH_VALUES.length; i++) {
    await prisma.attributeValue.upsert({
      where: {
        attributeDefinitionId_value: {
          attributeDefinitionId: attributeDefs.sleeveLength.id,
          value: SLEEVE_LENGTH_VALUES[i].value,
        },
      },
      update: {
        displayName: SLEEVE_LENGTH_VALUES[i].displayName,
        order: i,
        isActive: true,
      },
      create: {
        attributeDefinitionId: attributeDefs.sleeveLength.id,
        value: SLEEVE_LENGTH_VALUES[i].value,
        displayName: SLEEVE_LENGTH_VALUES[i].displayName,
        order: i,
        isActive: true,
      },
    });
  }

  // Neck type values
  for (let i = 0; i < NECK_TYPE_VALUES.length; i++) {
    await prisma.attributeValue.upsert({
      where: {
        attributeDefinitionId_value: {
          attributeDefinitionId: attributeDefs.neckType.id,
          value: NECK_TYPE_VALUES[i].value,
        },
      },
      update: {
        displayName: NECK_TYPE_VALUES[i].displayName,
        order: i,
        isActive: true,
      },
      create: {
        attributeDefinitionId: attributeDefs.neckType.id,
        value: NECK_TYPE_VALUES[i].value,
        displayName: NECK_TYPE_VALUES[i].displayName,
        order: i,
        isActive: true,
      },
    });
  }

  // Length values
  for (let i = 0; i < LENGTH_VALUES.length; i++) {
    await prisma.attributeValue.upsert({
      where: {
        attributeDefinitionId_value: {
          attributeDefinitionId: attributeDefs.length.id,
          value: LENGTH_VALUES[i].value,
        },
      },
      update: {
        displayName: LENGTH_VALUES[i].displayName,
        order: i,
        isActive: true,
      },
      create: {
        attributeDefinitionId: attributeDefs.length.id,
        value: LENGTH_VALUES[i].value,
        displayName: LENGTH_VALUES[i].displayName,
        order: i,
        isActive: true,
      },
    });
  }

  // Waist type values
  for (let i = 0; i < WAIST_TYPE_VALUES.length; i++) {
    await prisma.attributeValue.upsert({
      where: {
        attributeDefinitionId_value: {
          attributeDefinitionId: attributeDefs.waistType.id,
          value: WAIST_TYPE_VALUES[i].value,
        },
      },
      update: {
        displayName: WAIST_TYPE_VALUES[i].displayName,
        order: i,
        isActive: true,
      },
      create: {
        attributeDefinitionId: attributeDefs.waistType.id,
        value: WAIST_TYPE_VALUES[i].value,
        displayName: WAIST_TYPE_VALUES[i].displayName,
        order: i,
        isActive: true,
      },
    });
  }

  // Print values
  for (let i = 0; i < PRINT_VALUES.length; i++) {
    await prisma.attributeValue.upsert({
      where: {
        attributeDefinitionId_value: {
          attributeDefinitionId: attributeDefs.print.id,
          value: PRINT_VALUES[i].value,
        },
      },
      update: {
        displayName: PRINT_VALUES[i].displayName,
        order: i,
        isActive: true,
      },
      create: {
        attributeDefinitionId: attributeDefs.print.id,
        value: PRINT_VALUES[i].value,
        displayName: PRINT_VALUES[i].displayName,
        order: i,
        isActive: true,
      },
    });
  }
}

