'use client';

import { useState, useTransition, useEffect, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import Link from 'next/link';
import { ArrowLeft, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { MultiSelect } from '@/components/ui/multi-select';
import { Badge } from '@/components/ui/badge';

interface AttributeDefinition {
  id: string;
  key: string;
  name: string;
  type: 'TEXT' | 'NUMBER' | 'BOOLEAN' | 'SELECT';
  isRequired: boolean;
  isMultiValued?: boolean;
  widgetType?: string;
  values: Array<{ value: string; displayName: string }>;
}

interface ProductTypeSummary {
  id: string;
  name: string;
  description?: string | null;
}

interface Category {
  id: string;
  name: string;
  slug: string;
  productTypeId: string | null;
  productType?: {
    id: string;
    name: string;
    description?: string | null;
  } | null;
}

interface Brand {
  id: string;
  name: string;
  slug: string;
}

interface Product {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  shortDescription: string | null;
  categoryId: string;
  brandId: string | null;
  sku: string | null;
  material: string | null;
  design?: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  productTypeId: string | null;
}

interface ProductAttributeData {
  attributeDefinitionId: string;
  value: string;
  attributeDefinition?: {
    key: string;
    name: string;
  };
}

interface CreateProductFormProps {
  categories: Category[];
  brands: Brand[];
  disabled?: boolean;
  mode?: 'create' | 'edit';
  product?: Product;
  initialProductAttributes?: ProductAttributeData[]; // Existing product attributes for edit mode
  apiBasePath?: string; // Optional API base path (defaults to '/api/supplier/products')
  redirectPath?: string; // Optional redirect path template (defaults to '/supplier/products/{id}')
  productTypes?: ProductTypeSummary[];
  cancelPath?: string;
}

interface FormattedAttributeValue {
  value: string;
  label: string;
  colorHex: string | null;
}

const formatAttributeValueOption = (
  attributeKey: string,
  value: { value: string; displayName: string }
): FormattedAttributeValue => {
  if (attributeKey === 'color' && value.displayName) {
    const [labelPart, hexPart] = value.displayName.split('|');
    return {
      value: value.value,
      label: (labelPart || value.value).trim(),
      colorHex: hexPart ? hexPart.trim() : null,
    };
  }

  return {
    value: value.value,
    label: value.displayName || value.value,
    colorHex: null,
  };
};

export function CreateProductForm({
  categories,
  brands,
  disabled = false,
  mode = 'create',
  product,
  initialProductAttributes,
  apiBasePath = '/api/supplier/products',
  redirectPath = '/supplier/products',
  productTypes = [],
  cancelPath,
}: CreateProductFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const isEditMode = mode === 'edit' && !!product;
  const productTypeMap = useMemo(() => {
    const map = new Map<string, ProductTypeSummary>();
    productTypes.forEach((type) => map.set(type.id, type));
    return map;
  }, [productTypes]);

  const memoInitialProductAttributes = useMemo(
    () => initialProductAttributes ?? [],
    [initialProductAttributes],
  );

  const [formData, setFormData] = useState(() => ({
    name: product?.name ?? '',
    slug: product?.slug ?? '',
    description: product?.description ?? '',
    shortDescription: product?.shortDescription ?? '',
    categoryId: product?.categoryId ?? '',
    brandId: product?.brandId ?? '__none__',
    sku: product?.sku ?? '',
    material: product?.material ?? '',
    // Design is now variant-level, removed from product form
    metaTitle: product?.metaTitle ?? '',
    metaDescription: product?.metaDescription ?? '',
  }));

  const selectedCategory = useMemo(
    () => categories.find((category) => category.id === formData.categoryId),
    [categories, formData.categoryId]
  );

  const resolvedProductType =
    (selectedCategory?.productTypeId &&
      (productTypeMap.get(selectedCategory.productTypeId) ||
        selectedCategory.productType)) ||
    selectedCategory?.productType ||
    null;

  const productTypeBadgeLabel = selectedCategory
    ? resolvedProductType?.name || 'General (No product type)'
    : 'Awaiting category';

  const productTypeBadgeVariant = resolvedProductType ? 'info' : 'secondary';

  const productTypeDescription = selectedCategory
    ? resolvedProductType?.description ||
      'This category inherits a general catalog template. Attributes will follow this mapping.'
    : 'Choose a category to reveal the product type and attribute schema.';

  const [productAttributes, setProductAttributes] = useState<Record<string, string | string[]>>({});
  const [categoryAttributes, setCategoryAttributes] = useState<AttributeDefinition[]>([]);
  const [materialAttribute, setMaterialAttribute] = useState<AttributeDefinition | null>(null);
  const [loadingAttributes, setLoadingAttributes] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const materialInitializedRef = useRef<string | null>(null); // Track which category we've initialized material for

  const materialAttributeOptions = useMemo(() => {
    if (!materialAttribute) return [];
    return materialAttribute.values.map((val) =>
      formatAttributeValueOption(materialAttribute.key, val)
    );
  }, [materialAttribute]);

  const materialAttributeValueArray = materialAttribute
    ? Array.isArray(productAttributes[materialAttribute.id])
      ? (productAttributes[materialAttribute.id] as string[])
      : productAttributes[materialAttribute.id]
        ? [productAttributes[materialAttribute.id] as string]
        : []
    : [];
  const materialAttributeSingleValue = materialAttributeValueArray[0] || '';
  const selectedMaterialOption =
    materialAttributeOptions.find((option) => option.value === materialAttributeSingleValue) || null;

  // Fetch material attribute once on mount (independent of category)
  // We'll get it from the first available category
  useEffect(() => {
    // Only fetch material if we don't have it yet
    if (materialAttribute) {
      return;
    }

    // Group initial product attributes by attributeDefinitionId
    const initialAttrsMap: Record<string, string[]> = {};
    memoInitialProductAttributes.forEach((pa) => {
      if (!initialAttrsMap[pa.attributeDefinitionId]) {
        initialAttrsMap[pa.attributeDefinitionId] = [];
      }
      initialAttrsMap[pa.attributeDefinitionId].push(pa.value);
    });

    // Try to get material from any category (use first category if available, or selected category)
    const categoryId = formData.categoryId || (categories.length > 0 ? categories[0].id : null);
    
    if (categoryId) {
      fetch(`/api/categories/${categoryId}/attributes`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success) {
            const allAttrs = data.data.productAttributes || [];
            const materialAttr = allAttrs.find((attr: AttributeDefinition) => attr.key === 'material');
            
            if (materialAttr) {
              setMaterialAttribute(materialAttr);
              
              // Initialize material value from initialProductAttributes first, then fall back to product?.material
              const materialValues = initialAttrsMap[materialAttr.id];
              const productMaterial = product?.material;
              const currentMaterialValue = productAttributes[materialAttr.id];
              
              // In edit mode, always use initialProductAttributes if available
              const shouldUseInitialValues = isEditMode && materialValues && materialValues.length > 0;
              const shouldInitialize = !currentMaterialValue || shouldUseInitialValues;
              
              if (shouldInitialize) {
                if (materialValues && materialValues.length > 0) {
                  // Use values from ProductAttribute table
                  if (materialAttr.isMultiValued) {
                    setProductAttributes((prev) => ({
                      ...prev,
                      [materialAttr.id]: materialValues,
                    }));
                  } else {
                    setProductAttributes((prev) => ({
                      ...prev,
                      [materialAttr.id]: materialValues[0],
                    }));
                  }
                } else if (productMaterial && !currentMaterialValue) {
                  // Fall back to legacy product.material field only if no current value
                  if (materialAttr.isMultiValued) {
                    setProductAttributes((prev) => ({
                      ...prev,
                      [materialAttr.id]: productMaterial.split(',').map(v => v.trim()).filter(Boolean),
                    }));
                  } else {
                    setProductAttributes((prev) => ({
                      ...prev,
                      [materialAttr.id]: productMaterial,
                    }));
                  }
                } else if (materialAttr.isMultiValued && !currentMaterialValue) {
                  setProductAttributes((prev) => ({
                    ...prev,
                    [materialAttr.id]: [],
                  }));
                }
              }
            } else {
              console.warn('Material attribute not found in category attributes');
            }
          }
        })
        .catch((err) => {
          console.error('Failed to fetch material attribute:', err);
        });
    } else if (categories.length === 0) {
      // If no categories available yet, we'll wait for them to load
      // Material will be fetched when category is selected
    }
  }, [materialAttribute, formData.categoryId, categories.length, product?.material, memoInitialProductAttributes]);

  // Fetch attributes when category changes
  useEffect(() => {
    if (!formData.categoryId) {
      setCategoryAttributes([]);
      // Don't clear materialAttribute - keep it available
      return;
    }

    setLoadingAttributes(true);
    
    // Group initial product attributes by attributeDefinitionId
    const initialAttrsMap: Record<string, string[]> = {};
    memoInitialProductAttributes.forEach((pa) => {
      if (!initialAttrsMap[pa.attributeDefinitionId]) {
        initialAttrsMap[pa.attributeDefinitionId] = [];
      }
      initialAttrsMap[pa.attributeDefinitionId].push(pa.value);
    });
    
    fetch(`/api/categories/${formData.categoryId}/attributes`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          const allAttrs = data.data.productAttributes || [];
          // Check if material is in category attributes (it should always be there now)
          const materialAttr = allAttrs.find((attr: AttributeDefinition) => attr.key === 'material');
          
          // Set material attribute if found and not already set
          if (materialAttr && !materialAttribute) {
            setMaterialAttribute(materialAttr);
          }
          
          // Initialize material values if we have the attribute (whether just set or already set)
          if (materialAttr) {
            const materialValues = initialAttrsMap[materialAttr.id];
            const productMaterial = product?.material;
            
            // In edit mode, always use initialProductAttributes if available (they're the source of truth)
            // In create mode, only initialize if we don't have a value yet
            const currentMaterialValue = productAttributes[materialAttr.id];
            const shouldUseInitialValues = isEditMode && materialValues && materialValues.length > 0;
            const shouldInitialize = !currentMaterialValue || shouldUseInitialValues;
            
            if (shouldInitialize) {
              if (materialValues && materialValues.length > 0) {
                // Use values from ProductAttribute table (source of truth)
                if (materialAttr.isMultiValued) {
                  setProductAttributes((prev) => ({
                    ...prev,
                    [materialAttr.id]: materialValues,
                  }));
                } else {
                  setProductAttributes((prev) => ({
                    ...prev,
                    [materialAttr.id]: materialValues[0],
                  }));
                }
              } else if (productMaterial && !currentMaterialValue) {
                // Fall back to legacy product.material field only if no current value
                if (materialAttr.isMultiValued) {
                  setProductAttributes((prev) => ({
                    ...prev,
                    [materialAttr.id]: productMaterial.split(',').map(v => v.trim()).filter(Boolean),
                  }));
                } else {
                  setProductAttributes((prev) => ({
                    ...prev,
                    [materialAttr.id]: productMaterial,
                  }));
                }
              } else if (materialAttr.isMultiValued && !currentMaterialValue) {
                setProductAttributes((prev) => ({
                  ...prev,
                  [materialAttr.id]: [],
                }));
              }
            }
          }
          
          // Filter out material from category attributes since we handle it separately
          const attrsWithoutMaterial = allAttrs.filter(
            (attr: AttributeDefinition) => attr.key !== 'material'
          );
          
          // Initialize all attributes at once to avoid multiple state updates
          const initialAttrs: Record<string, string | string[]> = {};
          
          // Initialize other attribute values from initialProductAttributes or empty arrays
          attrsWithoutMaterial.forEach((attr: AttributeDefinition) => {
            const existingValues = initialAttrsMap[attr.id];
            if (existingValues && existingValues.length > 0) {
              // Use values from ProductAttribute table
              if (attr.isMultiValued) {
                initialAttrs[attr.id] = existingValues;
              } else {
                initialAttrs[attr.id] = existingValues[0];
              }
            } else if (attr.isMultiValued) {
              initialAttrs[attr.id] = [];
            }
          });
          
          // Set all state at once
          setCategoryAttributes(attrsWithoutMaterial);
          if (Object.keys(initialAttrs).length > 0) {
            setProductAttributes((prev) => ({ ...prev, ...initialAttrs }));
          }
        }
      })
      .catch((err) => {
        console.error('Failed to fetch category attributes:', err);
      })
      .finally(() => {
        setLoadingAttributes(false);
      });
  }, [formData.categoryId, product?.id, memoInitialProductAttributes]);

  // Auto-generate slug from name
  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value;
    setFormData((prev) => ({
      ...prev,
      name,
      slug: !isEditMode || !prev.slug ? generateSlug(name) : prev.slug,
    }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrors({});

    // Validation
    if (!formData.name.trim()) {
      setErrors({ name: 'Product name is required' });
      toast.error('Product name is required');
      return;
    }

    if (!formData.slug.trim()) {
      setErrors({ slug: 'Product slug is required' });
      toast.error('Product slug is required');
      return;
    }

    if (!formData.categoryId) {
      setErrors({ categoryId: 'Category is required' });
      toast.error('Please select a category');
      return;
    }

    // Validate slug format
    const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
    if (!slugRegex.test(formData.slug)) {
      setErrors({ slug: 'Slug must contain only lowercase letters, numbers, and hyphens' });
      toast.error('Invalid slug format');
      return;
    }

    startTransition(async () => {
      try {
        const endpoint = isEditMode ? `${apiBasePath}/${product?.id}` : apiBasePath;
        const method = isEditMode ? 'PATCH' : 'POST';
        const response = await fetch(endpoint, {
          method,
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: formData.name.trim(),
            slug: formData.slug.trim(),
            description: formData.description.trim() || undefined,
            shortDescription: formData.shortDescription.trim() || undefined,
            categoryId: formData.categoryId,
            brandId: formData.brandId && formData.brandId !== '__none__' ? formData.brandId : undefined,
            sku: formData.sku.trim() || undefined,
            // Keep for backward compatibility (design is now variant-level)
            material: formData.material.trim() || undefined,
            // New normalized attributes - handle both single and multiple values
            productAttributes: Object.entries(productAttributes)
              .flatMap(([attributeDefinitionId, value]) => {
                if (Array.isArray(value)) {
                  // For multi-valued attributes, create one entry per value
                  return value
                    .filter((v) => v && v.trim())
                    .map((v) => ({
                attributeDefinitionId,
                      value: v.trim(),
                    }));
                } else {
                  // For single-valued attributes
                  return value && value.trim()
                    ? [{ attributeDefinitionId, value: value.trim() }]
                    : [];
                }
              }),
            metaTitle: formData.metaTitle.trim() || undefined,
            metaDescription: formData.metaDescription.trim() || undefined,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          if (data.requiresApproval) {
            toast.error(data.error || 'Your account must be approved to create products');
          } else {
            toast.error(data.error || 'Failed to create product');
            if (data.details) {
              setErrors(data.details);
            }
          }
          return;
        }

        toast.success(
          isEditMode
            ? 'Product updated successfully'
            : 'Product created successfully! Add variants to complete the product.',
          {
            duration: 5000,
            closeButton: true,
          }
        );
        const redirectId = isEditMode ? product?.id : data.data.id;
        router.push(`${redirectPath}/${redirectId}`);
        router.refresh();
      } catch (err) {
        console.error(isEditMode ? 'Update product error:' : 'Create product error:', err);
        toast.error('An unexpected error occurred');
      }
    });
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Basic Information</h2>
          
          <div className="space-y-2">
            <Label htmlFor="name">Product Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={handleNameChange}
              placeholder="e.g., Cotton T-Shirt"
              disabled={isPending || disabled}
              className={errors.name ? 'border-red-500' : ''}
            />
            {errors.name && (
              <p className="mt-1 text-sm text-red-600">{errors.name}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="slug">Product Slug *</Label>
            <Input
              id="slug"
              value={formData.slug}
              onChange={(e) => setFormData((prev) => ({ ...prev, slug: e.target.value }))}
              placeholder="e.g., cotton-t-shirt"
              disabled={isPending || disabled}
              className={errors.slug ? 'border-red-500' : ''}
            />
            {errors.slug && (
              <p className="mt-1 text-sm text-red-600">{errors.slug}</p>
            )}
            <p className="mt-1 text-xs text-gray-500">
              URL-friendly identifier. Auto-generated from name, but you can customize it.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="categoryId">Category *</Label>
            <Select
              value={formData.categoryId}
              onValueChange={(value) => setFormData((prev) => ({ ...prev, categoryId: value }))}
              disabled={isPending || disabled}
            >
              <SelectTrigger className={errors.categoryId ? 'border-red-500' : ''}>
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    <div className="flex flex-col">
                      <span>{category.name}</span>
                      <span className="text-xs text-gray-500">
                        {category.productType?.name || 'General (No product type)'}
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.categoryId && (
              <p className="mt-1 text-sm text-red-600">{errors.categoryId}</p>
            )}
            <div className="mt-3 rounded-lg border border-dashed border-gray-200 bg-gray-50 p-4">
              {selectedCategory ? (
                <>
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">Product Type Context</p>
                      <p className="text-xs text-gray-500">
                        We automatically map the product type based on the category you choose.
                      </p>
                    </div>
                    <Badge variant={productTypeBadgeVariant} size="sm">
                      {productTypeBadgeLabel}
                    </Badge>
                  </div>
                  <p className="mt-3 text-xs text-gray-600">{productTypeDescription}</p>
                </>
              ) : (
                <p className="text-sm text-gray-600">
                  Select a category to understand which product type and attribute schema will be
                  applied to this product.
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="brandId">Brand</Label>
            <Select
              value={formData.brandId}
              onValueChange={(value) => setFormData((prev) => ({ ...prev, brandId: value }))}
              disabled={isPending || disabled}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a brand (optional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">None</SelectItem>
                {brands.map((brand) => (
                  <SelectItem key={brand.id} value={brand.id}>
                    {brand.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="sku">SKU</Label>
            <Input
              id="sku"
              value={formData.sku}
              onChange={(e) => setFormData((prev) => ({ ...prev, sku: e.target.value }))}
              placeholder="e.g., CT-001"
              disabled={isPending || disabled}
            />
            <p className="mt-1 text-xs text-gray-500">
              Your internal product SKU (optional)
            </p>
          </div>

          {/* Material field - always shown as multiselect */}
          {materialAttribute ? (
            <div className="space-y-2">
              <Label htmlFor={`material-attr-${materialAttribute.id}`}>
                {materialAttribute.name} {materialAttribute.isRequired && <span className="text-red-500">*</span>}
              </Label>
              {materialAttribute.type === 'SELECT' && materialAttribute.values.length > 0 ? (
                materialAttribute.isMultiValued ? (
                  <MultiSelect
                    options={materialAttributeOptions.map((option) => ({
                      value: option.value,
                      label: option.label,
                      colorHex: option.colorHex || undefined,
                    }))}
                    value={materialAttributeValueArray}
                    onChange={(values) =>
                      setProductAttributes((prev) => ({ ...prev, [materialAttribute.id]: values }))
                    }
                    placeholder="Select materials..."
                    disabled={isPending || disabled}
                    searchable={true}
                  />
                ) : (
                  <Select
                    value={materialAttributeSingleValue}
                    onValueChange={(value) =>
                      setProductAttributes((prev) => ({ ...prev, [materialAttribute.id]: value }))
                    }
                    disabled={isPending || disabled}
                  >
                    <SelectTrigger>
                      <div className="flex items-center gap-2">
                        {materialAttribute.key === 'color' && selectedMaterialOption?.colorHex && materialAttributeSingleValue && (
                          <span
                            className="h-4 w-4 rounded border border-gray-300"
                            style={{ backgroundColor: selectedMaterialOption.colorHex }}
                            aria-hidden="true"
                          />
                        )}
                        <SelectValue placeholder="Select material" />
                      </div>
                    </SelectTrigger>
                    <SelectContent>
                      {materialAttributeOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          <span className="flex items-center gap-2">
                            {option.colorHex && (
                              <span
                                className="h-4 w-4 rounded border border-gray-300"
                                style={{ backgroundColor: option.colorHex }}
                                aria-hidden="true"
                              />
                            )}
                            {option.label}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )
              ) : (
                <Input
                  id={`material-attr-${materialAttribute.id}`}
                  value={Array.isArray(productAttributes[materialAttribute.id])
                    ? (productAttributes[materialAttribute.id] as string[]).join(', ')
                    : (productAttributes[materialAttribute.id] as string) || ''}
                  onChange={(e) =>
                    setProductAttributes((prev) => ({ ...prev, [materialAttribute.id]: e.target.value }))
                  }
                  placeholder="e.g., Cotton, Silk, Polyester"
                  disabled={isPending || disabled}
                />
              )}
              {materialAttribute.isRequired && (
                <p className="mt-1 text-xs text-red-500">
                  {materialAttribute.isMultiValued 
                    ? (!Array.isArray(productAttributes[materialAttribute.id]) || (productAttributes[materialAttribute.id] as string[]).length === 0 ? 'This field is required' : '')
                    : (() => {
                        const value = productAttributes[materialAttribute.id];
                        return !value || (typeof value === 'string' && !value.trim()) ? 'This field is required' : '';
                      })()
                  }
                </p>
              )}
              <p className="mt-1 text-xs text-gray-500">
                Product material (optional). You can select multiple materials.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="material">Material</Label>
              <p className="text-sm text-gray-500">Loading material options...</p>
            </div>
          )}

          {/* Dynamic Product Attributes based on Category */}
          {categoryAttributes.length > 0 && (
            <div className="space-y-4 pt-4 border-t border-gray-200">
              <h3 className="text-sm font-semibold text-gray-900">Product Attributes</h3>
              {loadingAttributes ? (
                <p className="text-sm text-gray-500">Loading attributes...</p>
              ) : (
                categoryAttributes
                  .filter((attr) => attr.key !== 'material') // Double-check: exclude material from category attributes
                  .map((attr) => {
                  const isMultiValued = attr.isMultiValued ?? false;
                  const currentValue = productAttributes[attr.id];
                  const arrayValue = Array.isArray(currentValue) ? currentValue : (currentValue ? [currentValue] : []);
                  const singleValue = Array.isArray(currentValue) ? (currentValue[0] || '') : (currentValue || '');
                  const formattedValues = attr.values.map((val) =>
                    formatAttributeValueOption(attr.key, val)
                  );
                  const selectedOption = formattedValues.find((val) => val.value === singleValue);

                  return (
                  <div key={attr.id}>
                    <Label htmlFor={`attr-${attr.id}`}>
                      {attr.name} {attr.isRequired && <span className="text-red-500">*</span>}
                    </Label>
                    {attr.type === 'SELECT' && attr.values.length > 0 ? (
                        isMultiValued ? (
                          <MultiSelect
                            options={formattedValues.map((val) => ({
                              value: val.value,
                              label: val.label,
                              colorHex: val.colorHex || undefined,
                            }))}
                            value={arrayValue}
                            onChange={(values) =>
                              setProductAttributes((prev) => ({ ...prev, [attr.id]: values }))
                            }
                            placeholder={`Select ${attr.name.toLowerCase()}...`}
                            disabled={isPending || disabled}
                            searchable={attr.values.length > 5}
                          />
                        ) : (
                      <Select
                            value={singleValue}
                        onValueChange={(value) =>
                          setProductAttributes((prev) => ({ ...prev, [attr.id]: value }))
                        }
                        disabled={isPending || disabled}
                      >
                        <SelectTrigger>
                          <div className="flex items-center gap-2">
                            {attr.key === 'color' && selectedOption?.colorHex && singleValue && (
                              <span
                                className="h-4 w-4 rounded border border-gray-300"
                                style={{ backgroundColor: selectedOption.colorHex }}
                                aria-hidden="true"
                              />
                            )}
                            <SelectValue placeholder={`Select ${attr.name.toLowerCase()}`} />
                          </div>
                        </SelectTrigger>
                        <SelectContent>
                          {formattedValues.map((val) => (
                            <SelectItem key={val.value} value={val.value}>
                              <span className="flex items-center gap-2">
                                {val.colorHex && (
                                  <span
                                    className="h-4 w-4 rounded border border-gray-300"
                                    style={{ backgroundColor: val.colorHex }}
                                    aria-hidden="true"
                                  />
                                )}
                                {val.label}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                        )
                    ) : (
                      <Input
                        id={`attr-${attr.id}`}
                        type={attr.type === 'NUMBER' ? 'number' : 'text'}
                          value={singleValue}
                        onChange={(e) =>
                          setProductAttributes((prev) => ({ ...prev, [attr.id]: e.target.value }))
                        }
                        placeholder={`Enter ${attr.name.toLowerCase()}`}
                        disabled={isPending || disabled}
                        required={attr.isRequired}
                      />
                    )}
                      {attr.isRequired && (
                        <p className="mt-1 text-xs text-red-500">
                          {isMultiValued 
                            ? (!Array.isArray(currentValue) || currentValue.length === 0 ? 'This field is required' : '')
                            : (!currentValue || (typeof currentValue === 'string' && !currentValue.trim()) ? 'This field is required' : '')
                          }
                        </p>
                    )}
                  </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Descriptions */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Descriptions</h2>
          
          <div>
            <Label htmlFor="shortDescription">Short Description</Label>
            <Textarea
              id="shortDescription"
              value={formData.shortDescription}
              onChange={(e) => setFormData((prev) => ({ ...prev, shortDescription: e.target.value }))}
              placeholder="Brief product description (shown in listings)"
              rows={3}
              disabled={isPending || disabled}
            />
            <p className="mt-1 text-xs text-gray-500">
              Brief description shown in product listings (optional)
            </p>
          </div>

          <div>
            <Label htmlFor="description">Full Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Detailed product description"
              rows={6}
              disabled={isPending || disabled}
            />
            <p className="mt-1 text-xs text-gray-500">
              Detailed product description (optional)
            </p>
          </div>
        </div>

        {/* SEO */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">SEO (Optional)</h2>
          
          <div>
            <Label htmlFor="metaTitle">Meta Title</Label>
            <Input
              id="metaTitle"
              value={formData.metaTitle}
              onChange={(e) => setFormData((prev) => ({ ...prev, metaTitle: e.target.value }))}
              placeholder="SEO title for search engines"
              disabled={isPending || disabled}
            />
          </div>

          <div>
            <Label htmlFor="metaDescription">Meta Description</Label>
            <Textarea
              id="metaDescription"
              value={formData.metaDescription}
              onChange={(e) => setFormData((prev) => ({ ...prev, metaDescription: e.target.value }))}
              placeholder="SEO description for search engines"
              rows={3}
              disabled={isPending || disabled}
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between border-t border-gray-200 pt-6">
          <Link
            href={
              cancelPath
                ? cancelPath
                : isEditMode && product
                ? `/supplier/products/${product.id}`
                : redirectPath || '/supplier/products'
            }
          >
            <Button type="button" variant="outline" disabled={isPending}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Cancel
            </Button>
          </Link>
          <Button type="submit" disabled={isPending || disabled}>
            <Save className="mr-2 h-4 w-4" />
            {isPending ? (isEditMode ? 'Saving...' : 'Creating...') : isEditMode ? 'Save Changes' : 'Create Product'}
          </Button>
        </div>
      </form>
    </div>
  );
}

