'use client';

import { useMemo, useState, useTransition, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import Link from 'next/link';
import { ArrowLeft, Plus, Trash2, Save, Image as ImageIcon, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { MultiSelect } from '@/components/ui/multi-select';

interface AttributeDefinition {
  id: string;
  key: string;
  name: string;
  type: 'TEXT' | 'NUMBER' | 'BOOLEAN' | 'SELECT';
  isRequired: boolean;
  isMultiValued?: boolean;
  widgetType?: string;
  values: Array<{ value: string; displayName: string | null }>;
}

interface VariantFormProps {
  productId: string;
  categoryId?: string; // Category ID to fetch variant attributes
  mode?: 'create' | 'edit';
  variant?: {
    id: string;
    name: string | null;
    sku: string;
    price: number;
    comparePrice: number | null;
    stockQuantity: number;
    weight: number | null;
    barcode: string | null;
    isActive: boolean;
    attributes: Record<string, string>;
    variantAttributes?: Array<{
      attributeDefinitionId: string;
      value: string;
    }>;
    images?: Array<{
      id: string;
      url: string;
      alt: string | null;
      order: number;
      isPrimary: boolean;
    }>;
  };
}

interface AttributeRow {
  key: string;
  value: string;
}

interface ImageRow {
  url: string;
  alt: string;
  isPrimary: boolean;
}

export function VariantForm({ productId, categoryId, mode = 'create', variant }: VariantFormProps) {
  const formatAttributeValueDisplay = (
    attributeKey: string,
    value: { value: string; displayName: string | null }
  ) => {
    if (attributeKey === 'color' && value.displayName) {
      const [labelPart, hexPart] = value.displayName.split('|');
      return {
        label: (labelPart || value.value || '').trim(),
        colorHex: hexPart ? hexPart.trim() : null,
      };
    }

    return {
      label: value.displayName || value.value,
      colorHex: null,
    };
  };
  const router = useRouter();
  const isEditMode = mode === 'edit' && !!variant;
  const [isPending, startTransition] = useTransition();
  
  // Variant-level attributes from category
  const [variantAttributes, setVariantAttributes] = useState<AttributeDefinition[]>([]);
  const [variantAttributeValues, setVariantAttributeValues] = useState<Record<string, string | string[]>>({});
  const [loadingVariantAttributes, setLoadingVariantAttributes] = useState(false);

  const initialAttributes = useMemo<AttributeRow[]>(() => {
    if (variant?.attributes) {
      return Object.entries(variant.attributes).map(([key, value]) => ({
        key,
        value,
      }));
    }
    return [{ key: '', value: '' }];
  }, [variant]);

  const [formData, setFormData] = useState({
    name: variant?.name ?? '',
    sku: variant?.sku ?? '',
    price: variant ? Number(variant.price).toString() : '',
    comparePrice: variant?.comparePrice ? Number(variant.comparePrice).toString() : '',
    stockQuantity: variant ? Number(variant.stockQuantity).toString() : '0',
    weight: variant?.weight ? Number(variant.weight).toString() : '',
    barcode: variant?.barcode ?? '',
    isActive: variant?.isActive ?? true,
  });

  const initialImages = useMemo<ImageRow[]>(() => {
    if (variant?.images && variant.images.length > 0) {
      return variant.images
        .sort((a, b) => {
          if (a.isPrimary) return -1;
          if (b.isPrimary) return 1;
          return a.order - b.order;
        })
        .map((img) => ({
          url: img.url,
          alt: img.alt || '',
          isPrimary: img.isPrimary,
        }));
    }
    return [];
  }, [variant]);

  const [attributes, setAttributes] = useState<AttributeRow[]>(initialAttributes);
  const [images, setImages] = useState<ImageRow[]>(initialImages);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Fetch variant-level attributes when categoryId is available
  useEffect(() => {
    if (categoryId) {
      setLoadingVariantAttributes(true);
      fetch(`/api/categories/${categoryId}/attributes`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success) {
            setVariantAttributes(data.data.variantAttributes || []);
            // Initialize attribute values from existing variant
            const initialValues: Record<string, string | string[]> = {};
            
            // Group variant attributes by attributeDefinitionId for multi-valued attributes
            const attributeGroups: Record<string, string[]> = {};
            if (variant?.variantAttributes) {
              variant.variantAttributes.forEach((va) => {
                if (!attributeGroups[va.attributeDefinitionId]) {
                  attributeGroups[va.attributeDefinitionId] = [];
                }
                attributeGroups[va.attributeDefinitionId].push(va.value);
              });
            }
            
            // Process each attribute definition
            data.data.variantAttributes?.forEach((attr: AttributeDefinition) => {
              if (attributeGroups[attr.id] && attributeGroups[attr.id].length > 0) {
                // If multi-valued, use array; otherwise use first value
                if (attr.isMultiValued) {
                  initialValues[attr.id] = attributeGroups[attr.id];
                } else {
                  initialValues[attr.id] = attributeGroups[attr.id][0];
                }
              } else if (variant?.attributes && variant.attributes[attr.key]) {
                // Legacy attributes support
                const value = variant.attributes[attr.key];
                if (attr.isMultiValued) {
                  initialValues[attr.id] = typeof value === 'string' 
                    ? value.split(',').map(v => v.trim()).filter(Boolean)
                    : Array.isArray(value) ? value : [];
                } else {
                  initialValues[attr.id] = typeof value === 'string' ? value : (Array.isArray(value) ? value[0] : '');
                }
              } else {
                // Initialize empty arrays for multi-valued attributes
                if (attr.isMultiValued) {
                  initialValues[attr.id] = [];
                }
              }
            });
            setVariantAttributeValues(initialValues);
          }
        })
        .catch((err) => {
          console.error('Failed to fetch variant attributes:', err);
        })
        .finally(() => {
          setLoadingVariantAttributes(false);
        });
    }
  }, [categoryId, variant]);

  const handleAttributeChange = (index: number, field: keyof AttributeRow, value: string) => {
    setAttributes((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const addAttributeRow = () => {
    setAttributes((prev) => [...prev, { key: '', value: '' }]);
  };

  const removeAttributeRow = (index: number) => {
    setAttributes((prev) => prev.filter((_, idx) => idx !== index));
  };

  const addImageRow = () => {
    if (images.length >= 5) {
      toast.error('Maximum 5 images allowed per variant');
      return;
    }
    setImages((prev) => [...prev, { url: '', alt: '', isPrimary: prev.length === 0 }]);
  };

  const removeImageRow = (index: number) => {
    setImages((prev) => {
      const removed = prev[index];
      const updated = prev.filter((_, idx) => idx !== index);
      // If removed image was primary and there are other images, make first one primary
      if (removed.isPrimary && updated.length > 0) {
        updated[0].isPrimary = true;
      }
      return updated;
    });
  };

  const handleImageChange = (index: number, field: keyof ImageRow, value: string | boolean) => {
    setImages((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      
      // If setting as primary, unset others
      if (field === 'isPrimary' && value === true) {
        next.forEach((img, idx) => {
          if (idx !== index) img.isPrimary = false;
        });
      }
      
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrors({});

    if (!formData.sku.trim()) {
      setErrors({ sku: 'SKU is required' });
      toast.error('SKU is required');
      return;
    }

    if (!formData.price || Number(formData.price) <= 0) {
      setErrors({ price: 'Price must be greater than 0' });
      toast.error('Price must be greater than 0');
      return;
    }

    if (!Number.isFinite(Number(formData.stockQuantity))) {
      setErrors({ stockQuantity: 'Stock quantity must be a number' });
      toast.error('Invalid stock quantity');
      return;
    }

    // Validate images
    const validImages = images.filter((img) => img.url.trim());
    if (validImages.length > 5) {
      setErrors({ images: 'Maximum 5 images allowed per variant' });
      toast.error('Maximum 5 images allowed per variant');
      return;
    }

    // Ensure at least one image is primary if images exist
    const hasPrimary = validImages.some((img) => img.isPrimary);
    if (validImages.length > 0 && !hasPrimary) {
      validImages[0].isPrimary = true;
    }

    // Prepare normalized variant attributes - handle both single and multiple values
    const normalizedVariantAttributes = Object.entries(variantAttributeValues)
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
      });

    // Legacy attributes (for backward compatibility)
    const legacyAttributes = attributes
      .filter((attr) => attr.key.trim() && attr.value.trim())
      .map((attr) => ({ key: attr.key.trim(), value: attr.value.trim() }));

    const payload = {
      name: formData.name.trim() || undefined,
      sku: formData.sku.trim(),
      price: Number(formData.price),
      comparePrice: formData.comparePrice ? Number(formData.comparePrice) : undefined,
      stockQuantity: Number(formData.stockQuantity),
      weight: formData.weight ? Number(formData.weight) : undefined,
      barcode: formData.barcode.trim() || undefined,
      isActive: formData.isActive,
      // Legacy format for backward compatibility
      attributes: legacyAttributes.length > 0 ? legacyAttributes : undefined,
      // New normalized variant attributes
      variantAttributes: normalizedVariantAttributes.length > 0 ? normalizedVariantAttributes : undefined,
      images: validImages.length > 0
        ? validImages.map((img, index) => ({
            url: img.url.trim(),
            alt: img.alt.trim() || undefined,
            order: index,
            isPrimary: img.isPrimary,
          }))
        : undefined,
    };

    startTransition(async () => {
      try {
        const endpoint = isEditMode
          ? `/api/supplier/products/${productId}/variants/${variant?.id}`
          : `/api/supplier/products/${productId}/variants`;
        const method = isEditMode ? 'PATCH' : 'POST';

        const response = await fetch(endpoint, {
          method,
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });

        const data = await response.json();

        if (!response.ok) {
          toast.error(data.error || 'Failed to save variant');
          return;
        }

        toast.success(isEditMode ? 'Variant updated successfully' : 'Variant created successfully');
        router.push(`/supplier/products/${productId}/variants`);
        router.refresh();
      } catch (error) {
        console.error('Variant save error:', error);
        toast.error('An unexpected error occurred');
      }
    });
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
      <form className="space-y-6" onSubmit={handleSubmit}>
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Variant Basics</h2>
          <div>
            <Label htmlFor="name">Variant Name</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="e.g., Red / Large"
              disabled={isPending}
            />
            <p className="mt-1 text-xs text-gray-500">Optional label to identify this variant.</p>
          </div>

          <div>
            <Label htmlFor="sku">SKU *</Label>
            <Input
              id="sku"
              value={formData.sku}
              onChange={(e) => setFormData((prev) => ({ ...prev, sku: e.target.value }))}
              placeholder="Unique SKU"
              disabled={isPending || isEditMode} // SKU is immutable once created
              className={errors.sku ? 'border-red-500' : ''}
            />
            {errors.sku && <p className="mt-1 text-sm text-red-600">{errors.sku}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="price">Price (₹) *</Label>
              <Input
                id="price"
                type="number"
                step="0.01"
                min="0"
                value={formData.price}
                onChange={(e) => setFormData((prev) => ({ ...prev, price: e.target.value }))}
                disabled={isPending}
                className={errors.price ? 'border-red-500' : ''}
              />
            </div>
            <div>
              <Label htmlFor="comparePrice">Compare-at Price (₹)</Label>
              <Input
                id="comparePrice"
                type="number"
                step="0.01"
                min="0"
                value={formData.comparePrice}
                onChange={(e) => setFormData((prev) => ({ ...prev, comparePrice: e.target.value }))}
                disabled={isPending}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="stockQuantity">Stock Quantity *</Label>
              <Input
                id="stockQuantity"
                type="number"
                min="0"
                value={formData.stockQuantity}
                onChange={(e) => setFormData((prev) => ({ ...prev, stockQuantity: e.target.value }))}
                disabled={isPending}
                className={errors.stockQuantity ? 'border-red-500' : ''}
              />
            </div>
            <div>
              <Label htmlFor="weight">Weight (grams)</Label>
              <Input
                id="weight"
                type="number"
                min="0"
                step="0.01"
                value={formData.weight}
                onChange={(e) => setFormData((prev) => ({ ...prev, weight: e.target.value }))}
                disabled={isPending}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="barcode">Barcode</Label>
            <Input
              id="barcode"
              value={formData.barcode}
              onChange={(e) => setFormData((prev) => ({ ...prev, barcode: e.target.value }))}
              placeholder="e.g., EAN/UPC"
              disabled={isPending}
            />
          </div>

          <div className="flex items-center space-x-3">
            <input
              id="isActive"
              type="checkbox"
              checked={formData.isActive}
              onChange={(e) => setFormData((prev) => ({ ...prev, isActive: e.target.checked }))}
              disabled={isPending}
              className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
            />
            <Label htmlFor="isActive" className="text-sm text-gray-700">
              Variant is active and purchasable
            </Label>
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Variant Images</h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addImageRow}
              disabled={isPending || images.length >= 5}
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Image
            </Button>
          </div>
          <p className="text-xs text-gray-500">
            Add up to 5 images for this variant. One image will be marked as the cover image.
          </p>
          {errors.images && (
            <p className="text-sm text-red-600">{errors.images}</p>
          )}
          <div className="space-y-3">
            {images.map((image, index) => (
              <div
                key={`image-${index}`}
                className="grid gap-3 rounded-lg border border-gray-100 p-3 sm:grid-cols-[auto_1fr_auto_auto] items-center"
              >
                {/* Image Preview */}
                {image.url ? (
                  <div className="relative w-20 h-20 rounded-lg border border-gray-200 overflow-hidden bg-gray-50">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={image.url}
                      alt={image.alt || 'Preview'}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="80" height="80"%3E%3Crect width="80" height="80" fill="%23f3f4f6"/%3E%3Ctext x="50%25" y="50%25" text-anchor="middle" dy=".3em" fill="%239ca3af" font-size="12"%3EInvalid%3C/text%3E%3C/svg%3E';
                      }}
                    />
                    {image.isPrimary && (
                      <div className="absolute top-1 right-1 bg-yellow-400 rounded-full p-1">
                        <Star className="h-3 w-3 text-yellow-900 fill-current" />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="w-20 h-20 rounded-lg border border-gray-200 bg-gray-50 flex items-center justify-center">
                    <ImageIcon className="h-8 w-8 text-gray-400" />
                  </div>
                )}

                {/* Image URL */}
                <div className="flex-1">
                  <Input
                    type="url"
                    placeholder="Image URL (https://...)"
                    value={image.url}
                    onChange={(e) => handleImageChange(index, 'url', e.target.value)}
                    disabled={isPending}
                    className="mb-2"
                  />
                  <Input
                    placeholder="Alt text (optional)"
                    value={image.alt}
                    onChange={(e) => handleImageChange(index, 'alt', e.target.value)}
                    disabled={isPending}
                  />
                </div>

                {/* Set as Cover */}
                <Button
                  type="button"
                  variant={image.isPrimary ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => handleImageChange(index, 'isPrimary', !image.isPrimary)}
                  disabled={isPending || !image.url.trim()}
                  title={image.isPrimary ? 'Cover image' : 'Set as cover'}
                >
                  <Star className={`h-4 w-4 ${image.isPrimary ? 'fill-current' : ''}`} />
                </Button>

                {/* Remove */}
                <Button
                  type="button"
                  variant="ghost"
                  className="text-red-600 hover:text-red-700"
                  onClick={() => removeImageRow(index)}
                  disabled={isPending}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            {images.length === 0 && (
              <div className="text-center py-8 border-2 border-dashed border-gray-200 rounded-lg">
                <ImageIcon className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-500 mb-2">No images added yet</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addImageRow}
                  disabled={isPending}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add First Image
                </Button>
              </div>
            )}
          </div>
        </section>

        {/* Dynamic Variant Attributes based on Category */}
        {variantAttributes.length > 0 && (
          <section className="space-y-4 pt-4 border-t border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Variant Attributes</h2>
            {loadingVariantAttributes ? (
              <p className="text-sm text-gray-500">Loading attributes...</p>
            ) : (
              variantAttributes.map((attr) => {
                const isMultiValued = attr.isMultiValued ?? false;
                const currentValue = variantAttributeValues[attr.id];
                const arrayValue = Array.isArray(currentValue) ? currentValue : (currentValue ? [currentValue] : []);
                const singleValue = Array.isArray(currentValue) ? (currentValue[0] || '') : (currentValue || '');
                const formattedValues = attr.values.map((val) => {
                  const formatted = formatAttributeValueDisplay(attr.key, val);
                  return {
                    ...val,
                    formattedLabel: formatted.label,
                    colorHex: formatted.colorHex,
                  };
                });
                const selectedOption = formattedValues.find((val) => val.value === singleValue);

                return (
                  <div key={attr.id}>
                    <Label htmlFor={`variant-attr-${attr.id}`}>
                      {attr.name} {attr.isRequired && <span className="text-red-500">*</span>}
                    </Label>
                    {attr.type === 'SELECT' && attr.values.length > 0 ? (
                      isMultiValued ? (
                        <MultiSelect
                          options={formattedValues.map((val) => ({
                            value: val.value,
                            label: val.formattedLabel,
                            colorHex: val.colorHex || undefined,
                          }))}
                          value={arrayValue}
                          onChange={(values) =>
                            setVariantAttributeValues((prev) => ({ ...prev, [attr.id]: values }))
                          }
                          placeholder={`Select ${attr.name.toLowerCase()}...`}
                          disabled={isPending}
                          searchable={attr.values.length > 5}
                        />
                      ) : (
                        <Select
                          value={singleValue}
                          onValueChange={(value) =>
                            setVariantAttributeValues((prev) => ({ ...prev, [attr.id]: value }))
                          }
                          disabled={isPending}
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
                                  {val.formattedLabel}
                                </span>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )
                    ) : (
                      <Input
                        id={`variant-attr-${attr.id}`}
                        type={attr.type === 'NUMBER' ? 'number' : 'text'}
                        value={singleValue}
                        onChange={(e) =>
                          setVariantAttributeValues((prev) => ({ ...prev, [attr.id]: e.target.value }))
                        }
                        placeholder={`Enter ${attr.name.toLowerCase()}`}
                        disabled={isPending}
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
          </section>
        )}

        {/* Legacy Attributes (for custom attributes not in category) */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Custom Attributes</h2>
            <Button type="button" variant="outline" size="sm" onClick={addAttributeRow} disabled={isPending}>
              <Plus className="mr-2 h-4 w-4" />
              Add Custom Attribute
            </Button>
          </div>
          <p className="text-xs text-gray-500">
            Add custom key-value pairs for attributes not defined in the category (optional).
          </p>
          <div className="space-y-3">
            {attributes.map((attribute, index) => (
              <div
                key={`attribute-${index}`}
                className="grid gap-3 rounded-lg border border-gray-100 p-3 sm:grid-cols-[1fr_1fr_auto]"
              >
                <Input
                  placeholder="Attribute name (e.g., custom_field)"
                  value={attribute.key}
                  onChange={(e) => handleAttributeChange(index, 'key', e.target.value)}
                  disabled={isPending}
                />
                <Input
                  placeholder="Attribute value"
                  value={attribute.value}
                  onChange={(e) => handleAttributeChange(index, 'value', e.target.value)}
                  disabled={isPending}
                />
                <Button
                  type="button"
                  variant="ghost"
                  className="text-red-600 hover:text-red-700"
                  onClick={() => removeAttributeRow(index)}
                  disabled={isPending || attributes.length === 1}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </section>

        <div className="flex items-center justify-between border-t border-gray-200 pt-6">
          <Link href={`/supplier/products/${productId}/variants`}>
            <Button type="button" variant="outline" disabled={isPending}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Cancel
            </Button>
          </Link>
          <Button type="submit" disabled={isPending}>
            <Save className="mr-2 h-4 w-4" />
            {isPending ? (isEditMode ? 'Saving...' : 'Creating...') : isEditMode ? 'Save Changes' : 'Create Variant'}
          </Button>
        </div>
      </form>
    </div>
  );
}

