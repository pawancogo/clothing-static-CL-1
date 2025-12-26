'use client';

import Link from 'next/link';
import { useState, Fragment } from 'react';
import { 
  Edit, 
  Trash2, 
  Plus, 
  ChevronDown, 
  ChevronUp, 
  EyeOff, 
  Settings,
  Tag,
  Filter,
  Search,
  Package,
  Layers,
  CheckCircle2,
  XCircle,
  Info
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

interface AttributeValue {
  id: string;
  value: string;
  displayName: string | null;
  order: number;
  isActive: boolean;
}

interface AttributeDefinition {
  id: string;
  key: string;
  name: string;
  type: string;
  scope: string;
  widgetType: string | null;
  isMultiValued: boolean;
  isVariant: boolean;
  isRequired: boolean;
  isFilterable: boolean;
  isSearchable: boolean;
  order: number;
  description: string | null;
  productType: {
    id: string;
    name: string;
  } | null;
  attributeValues: AttributeValue[];
  _count: {
    productAttributes: number;
    variantAttributes: number;
    categoryAttributes: number;
    attributeValues: number;
  };
}

interface AttributeManagementProps {
  attributes: AttributeDefinition[];
  totalPages: number;
  currentPage: number;
  onOpenValues?: (attributeId: string, attributeName: string) => void;
  onOpenEdit?: (attributeId: string) => void;
}

export function AttributeManagement({ 
  attributes, 
  totalPages, 
  currentPage,
  onOpenValues,
  onOpenEdit 
}: AttributeManagementProps) {
  const [expandedAttributes, setExpandedAttributes] = useState<Set<string>>(new Set());
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    const newExpanded = new Set(expandedAttributes);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedAttributes(newExpanded);
  };

  const handleDelete = async (id: string, key: string) => {
    if (!confirm(`Are you sure you want to delete attribute "${key}"? This action cannot be undone.`)) {
      return;
    }

    setDeletingId(id);
    try {
      const response = await fetch(`/api/admin/attributes/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete attribute');
      }

      toast.success('Attribute deleted successfully');
      window.location.reload();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete attribute');
    } finally {
      setDeletingId(null);
    }
  };

  const parseColorHex = (displayName: string | null): string | null => {
    if (!displayName) return null;
    const parts = displayName.split('|');
    return parts.length > 1 ? parts[1] : null;
  };

  const getColorDisplayName = (displayName: string | null): string => {
    if (!displayName) return '';
    const parts = displayName.split('|');
    return parts[0] || displayName;
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'SELECT':
        return <Tag className="h-4 w-4" />;
      case 'TEXT':
        return <Search className="h-4 w-4" />;
      case 'NUMBER':
        return <Package className="h-4 w-4" />;
      case 'BOOLEAN':
        return <CheckCircle2 className="h-4 w-4" />;
      default:
        return <Settings className="h-4 w-4" />;
    }
  };

  const getScopeColor = (scope: string) => {
    return scope === 'VARIANT' 
      ? 'bg-blue-100 text-blue-700 border-blue-200' 
      : 'bg-purple-100 text-purple-700 border-purple-200';
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'SELECT':
        return 'bg-indigo-100 text-indigo-700 border-indigo-200';
      case 'TEXT':
        return 'bg-gray-100 text-gray-700 border-gray-200';
      case 'NUMBER':
        return 'bg-green-100 text-green-700 border-green-200';
      case 'BOOLEAN':
        return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  if (attributes.length === 0) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50 p-12 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
          <Settings className="h-8 w-8 text-gray-400" />
        </div>
        <h3 className="mt-4 text-lg font-semibold text-gray-900">No attributes found</h3>
        <p className="mt-2 text-sm text-gray-500">
          Get started by creating your first attribute definition.
        </p>
        <Link
          href="/admin/attributes/new"
          className="mt-6 inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <Plus className="mr-2 h-4 w-4" />
          Create Attribute
        </Link>
      </div>
    );
  }

  let groupOrder = 0;
  const groupedAttributes = attributes.reduce<Record<string, { id: string; name: string; order: number; attributes: AttributeDefinition[] }>>((acc, attr) => {
    const key = attr.productType?.id || 'global';
    if (!acc[key]) {
      acc[key] = {
        id: key,
        name: attr.productType?.name || 'Global attributes',
        order: groupOrder++,
        attributes: [],
      };
    }
    acc[key].attributes.push(attr);
    return acc;
  }, {});
  const orderedGroups = Object.values(groupedAttributes).sort((a, b) => a.order - b.order);

  return (
    <div className="space-y-8">
      {/* Summary Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Attributes</p>
              <p className="mt-1 text-2xl font-semibold text-gray-900">{attributes.length}</p>
            </div>
            <div className="rounded-lg bg-indigo-100 p-3">
              <Layers className="h-5 w-5 text-indigo-600" />
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Values</p>
              <p className="mt-1 text-2xl font-semibold text-gray-900">
                {attributes.reduce((sum, attr) => sum + attr._count.attributeValues, 0)}
              </p>
            </div>
            <div className="rounded-lg bg-green-100 p-3">
              <Tag className="h-5 w-5 text-green-600" />
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">In Use</p>
              <p className="mt-1 text-2xl font-semibold text-gray-900">
                {attributes.reduce((sum, attr) => 
                  sum + attr._count.productAttributes + attr._count.variantAttributes, 0
                )}
              </p>
            </div>
            <div className="rounded-lg bg-blue-100 p-3">
              <Package className="h-5 w-5 text-blue-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Attribute Groups */}
      {orderedGroups.map((group) => (
        <section key={group.id} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between rounded-xl border border-gray-200 bg-white px-4 py-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500">Product type</p>
              <h2 className="mt-1 text-xl font-semibold text-gray-900">{group.name}</h2>
              <p className="text-sm text-gray-500">{group.attributes.length} attribute{group.attributes.length !== 1 ? 's' : ''} on this page</p>
            </div>
            {group.id !== 'global' && group.attributes[0]?.productType?.id && (
              <Link
                href={`?productTypeId=${group.attributes[0].productType.id}`}
                className="mt-2 inline-flex items-center rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                View only {group.name}
              </Link>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {group.attributes.map((attr) => {
              const isExpanded = expandedAttributes.has(attr.id);
              const colorHex =
                attr.key === 'color' && attr.attributeValues.length > 0
                ? parseColorHex(attr.attributeValues[0].displayName)
                : null;
              const totalUsage = attr._count.productAttributes + attr._count.variantAttributes;

              return (
                <div
                  key={attr.id}
                  className="group h-full rounded-xl border border-gray-200 bg-white shadow-sm transition-all hover:shadow-md"
                >
                  <div className="flex h-full flex-col p-6">
                    <div className="flex flex-1 flex-col">
                      <div className="flex items-center gap-3">
                        <div className={`rounded-lg border p-2 ${getTypeColor(attr.type)}`}>
                          {getTypeIcon(attr.type)}
                        </div>
                        <div className="flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-lg font-semibold text-gray-900">{attr.name}</h3>
                            <Badge variant="outline" className="font-mono text-xs">
                              {attr.key}
                            </Badge>
                            {attr.key === 'color' && attr._count.attributeValues > 0 && (
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs text-gray-500">Colors:</span>
                                <div className="flex -space-x-1">
                                  {attr.attributeValues.slice(0, 4).map((value) => {
                                    const hex = parseColorHex(value.displayName);
                                    if (!hex) return null;
                                    return (
                                      <div
                                        key={value.id}
                                        className="h-4 w-4 rounded-full border-2 border-white shadow-sm ring-1 ring-gray-200"
                                        style={{ backgroundColor: hex }}
                                        title={`${getColorDisplayName(value.displayName)} (${hex})`}
                                      />
                                    );
                                  })}
                                  {attr._count.attributeValues > 4 && (
                                    <div className="flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-gray-100 text-[10px] font-semibold text-gray-600 shadow-sm ring-1 ring-gray-200">
                                      +{attr._count.attributeValues - 4}
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                          {attr.description && (
                            <p className="mt-1 text-sm text-gray-500">{attr.description}</p>
                          )}
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-3">
                        <Badge className={`${getScopeColor(attr.scope)} border`}>
                        {attr.scope}
                      </Badge>
                        <Badge variant="outline" className={getTypeColor(attr.type)}>
                          {attr.type}
                        </Badge>
                        <span className="inline-flex items-center rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-medium text-gray-700">
                          <Layers className="mr-1.5 h-3.5 w-3.5 text-gray-500" />
                          {attr.productType ? attr.productType.name : 'Global attribute'}
                        </span>
                        {attr.isRequired && (
                          <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                            Required
                          </Badge>
                        )}
                        {attr.isFilterable && (
                          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                            <Filter className="mr-1 h-3 w-3" />
                            Filterable
                          </Badge>
                        )}
                        <span className="text-sm text-gray-500">
                          Widget: {attr.widgetType || 'text'}
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div className="rounded-lg bg-gray-50 p-3">
                          <p className="text-xs font-medium text-gray-500">Values</p>
                          <div className="mt-1 flex items-center gap-2">
                            <p className="text-lg font-semibold text-gray-900">
                              {attr._count.attributeValues}
                            </p>
                        {attr.key === 'color' && colorHex && (
                          <div
                                className="h-5 w-5 rounded border border-gray-300 shadow-sm"
                            style={{ backgroundColor: colorHex }}
                            title={colorHex}
                          />
                        )}
                      </div>
                        </div>
                        <div className="rounded-lg bg-gray-50 p-3">
                          <p className="text-xs font-medium text-gray-500">Products</p>
                          <p className="mt-1 text-lg font-semibold text-gray-900">
                            {totalUsage}
                          </p>
                        </div>
                        <div className="rounded-lg bg-gray-50 p-3">
                          <p className="text-xs font-medium text-gray-500">Categories</p>
                          <p className="mt-1 text-lg font-semibold text-gray-900">
                            {attr._count.categoryAttributes}
                          </p>
                        </div>
                        <div className="rounded-lg bg-gray-50 p-3">
                          <p className="text-xs font-medium text-gray-500">Order</p>
                          <p className="mt-1 text-lg font-semibold text-gray-900">
                            {attr.order}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-col gap-2 md:ml-4">
                      {onOpenEdit ? (
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="w-full"
                          onClick={() => onOpenEdit(attr.id)}
                        >
                          <Edit className="mr-2 h-4 w-4" />
                          Edit
                        </Button>
                      ) : (
                        <Link href={`/admin/attributes/${attr.id}/edit`}>
                          <Button variant="outline" size="sm" className="w-full">
                            <Edit className="mr-2 h-4 w-4" />
                            Edit
                          </Button>
                        </Link>
                      )}
                      {onOpenValues ? (
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="w-full"
                          onClick={() => onOpenValues(attr.id, attr.name)}
                        >
                          <Plus className="mr-2 h-4 w-4" />
                          Values
                        </Button>
                      ) : (
                        <Link href={`/admin/attributes/${attr.id}/values`}>
                          <Button variant="outline" size="sm" className="w-full">
                            <Plus className="mr-2 h-4 w-4" />
                            Values
                          </Button>
                        </Link>
                      )}
                        <Button
                        variant="outline"
                          size="sm"
                          onClick={() => handleDelete(attr.id, attr.key)}
                          disabled={deletingId === attr.id}
                        className="w-full text-red-600 hover:text-red-700 hover:border-red-300"
                        >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete
                        </Button>
                      </div>

                    {attr._count.attributeValues > 0 && (
                      <div className="mt-4 border-t border-gray-200 pt-4">
                        <div className="flex w-full items-center justify-between">
                          <button
                            onClick={() => toggleExpand(attr.id)}
                            className="flex items-center gap-2 text-left text-sm font-medium text-gray-700 hover:text-gray-900"
                          >
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                            Preview Values ({attr._count.attributeValues} total)
                          </button>
                          {onOpenValues ? (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenValues(attr.id, attr.name);
                              }}
                              className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
                            >
                              Manage all →
                            </button>
                          ) : (
                            <Link
                              href={`/admin/attributes/${attr.id}/values`}
                              className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
                              onClick={(e) => e.stopPropagation()}
                            >
                              Manage all →
                            </Link>
                          )}
                          </div>

                        {isExpanded && (
                          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                            {attr.attributeValues.map((value) => {
                              const hex = attr.key === 'color' ? parseColorHex(value.displayName) : null;
                              const displayName = getColorDisplayName(value.displayName);
                              const isColorAttr = attr.key === 'color';
                              
                              return (
                                <div
                                  key={value.id}
                                  className={`group/item flex items-center gap-2 rounded-lg border border-gray-200 bg-white p-2.5 transition-colors hover:border-indigo-300 hover:bg-indigo-50 ${
                                    isColorAttr && hex ? 'flex-col' : ''
                                  }`}
                                >
                                  {isColorAttr && hex ? (
                                    <>
                                    <div
                                        className="h-10 w-full flex-shrink-0 rounded-lg border-2 border-gray-300 shadow-md"
                                      style={{ backgroundColor: hex }}
                                      title={hex}
                                    />
                                      <div className="w-full text-center">
                                        <div className="text-sm font-medium text-gray-900 truncate">
                                          {displayName || value.value}
                                        </div>
                                        <div className="text-xs text-gray-500 font-mono mt-0.5">
                                          {hex}
                                        </div>
                                        {value.value !== displayName && (
                                          <div className="text-xs text-gray-400 truncate font-mono mt-0.5">
                                            {value.value}
                                          </div>
                                        )}
                                        {!value.isActive && (
                                          <div className="mt-1 flex items-center justify-center">
                                            <EyeOff className="h-3 w-3 text-gray-400" />
                                          </div>
                                        )}
                                      </div>
                                    </>
                                  ) : (
                                    <>
                                  <div className="flex-1 min-w-0">
                                        <div className="text-sm font-medium text-gray-900 truncate">
                                      {displayName || value.value}
                                    </div>
                                    {value.value !== displayName && (
                                          <div className="text-xs text-gray-500 truncate font-mono">
                                        {value.value}
                                      </div>
                                    )}
                                  </div>
                                  {!value.isActive && (
                                        <EyeOff className="h-3.5 w-3.5 flex-shrink-0 text-gray-400" />
                                      )}
                                    </>
                                  )}
                                </div>
                              );
                            })}
                          {attr._count.attributeValues > attr.attributeValues.length && (
                            <Link
                              href={`/admin/attributes/${attr.id}/values`}
                                className="flex items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 p-2.5 text-sm font-medium text-gray-600 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                            >
                                +{attr._count.attributeValues - attr.attributeValues.length} more
                            </Link>
                          )}
                        </div>
                        )}
                      </div>
                  )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-6 py-4">
          <div className="text-sm text-gray-700">
            Page <span className="font-semibold">{currentPage}</span> of{' '}
            <span className="font-semibold">{totalPages}</span>
          </div>
          <div className="flex gap-2">
            {currentPage > 1 && (
              <Link
                href={`?page=${currentPage - 1}`}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
              >
                Previous
              </Link>
            )}
            {currentPage < totalPages && (
              <Link
                href={`?page=${currentPage + 1}`}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
              >
                Next
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
