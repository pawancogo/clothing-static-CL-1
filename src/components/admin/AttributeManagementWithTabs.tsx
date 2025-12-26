'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { AttributeManagement } from './AttributeManagement';
import { AttributeValuesManagement } from './AttributeValuesManagement';
import { CustomSelect } from '@/components/custom-select';

interface Tab {
  id: string;
  label: string;
  type: 'list' | 'values' | 'edit';
  attributeId?: string;
  attributeName?: string;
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
  attributeValues: any[];
  _count: {
    productAttributes: number;
    variantAttributes: number;
    categoryAttributes: number;
    attributeValues: number;
  };
}

interface AttributeManagementWithTabsProps {
  attributes: AttributeDefinition[];
  totalPages: number;
  currentPage: number;
  productTypes: { id: string; name: string }[];
}

export function AttributeManagementWithTabs({ 
  attributes, 
  totalPages, 
  currentPage,
  productTypes
}: AttributeManagementWithTabsProps) {
  const [tabs, setTabs] = useState<Tab[]>([{ id: 'list', label: 'Attributes', type: 'list' }]);
  const [activeTab, setActiveTab] = useState<string>('list');
  const [attributeData, setAttributeData] = useState<Record<string, AttributeDefinition>>({});
  const [loadingAttributes, setLoadingAttributes] = useState<Set<string>>(new Set());
  const [quickAttributeId, setQuickAttributeId] = useState<string>('');

  const openValuesTab = async (attributeId: string, attributeName: string) => {
    const tabId = `values-${attributeId}`;
    
    // Check if tab already exists
    if (tabs.find((t) => t.id === tabId)) {
      setActiveTab(tabId);
      return;
    }

    // Add new tab
    const newTab: Tab = {
      id: tabId,
      label: `Values: ${attributeName}`,
      type: 'values',
      attributeId,
      attributeName,
    };

    setTabs((prev) => [...prev, newTab]);
    setActiveTab(tabId);

    // Fetch attribute data if not already loaded
    if (!attributeData[attributeId]) {
      setLoadingAttributes((prev) => new Set(prev).add(attributeId));
      try {
        const response = await fetch(`/api/admin/attributes/${attributeId}`);
        if (response.ok) {
          const data = await response.json();
          setAttributeData((prev) => ({ ...prev, [attributeId]: data }));
        }
      } catch (error) {
        console.error('Failed to fetch attribute:', error);
      } finally {
        setLoadingAttributes((prev) => {
          const next = new Set(prev);
          next.delete(attributeId);
          return next;
        });
      }
    }
  };

  const openEditTab = (attributeId: string) => {
    // For edit, we'll redirect to the edit page for now
    // Could be enhanced to load edit form in a tab later
    window.location.href = `/admin/attributes/${attributeId}/edit`;
  };

  const closeTab = (tabId: string) => {
    if (tabId === 'list') return; // Can't close the list tab
    
    setTabs((prev) => {
      const newTabs = prev.filter((t) => t.id !== tabId);
      // If we closed the active tab, switch to the previous one or list
      if (activeTab === tabId) {
        const index = prev.findIndex((t) => t.id === tabId);
        const newActiveTab = index > 0 ? prev[index - 1].id : 'list';
        setActiveTab(newActiveTab);
      }
      return newTabs;
    });
  };

  // Build product type summary from current page
  const productTypeSummary = attributes.reduce<Record<string, { name: string; count: number }>>((acc, attr) => {
    const typeId = attr.productType?.id || 'global';
    const typeName = attr.productType?.name || 'Global Attribute';
    if (!acc[typeId]) {
      acc[typeId] = { name: typeName, count: 0 };
    }
    acc[typeId].count += 1;
    return acc;
  }, {});

  const summaryList =
    productTypes.length > 0
      ? [
          ...productTypes.map((pt) => ({
            id: pt.id,
            name: pt.name,
            count: productTypeSummary[pt.id]?.count || 0,
          })),
          ...(productTypeSummary.global
            ? [{ id: 'global', name: productTypeSummary.global.name, count: productTypeSummary.global.count }]
            : []),
        ]
      : Object.entries(productTypeSummary).map(([id, summary]) => ({ id, ...summary }));

  const handleQuickSelect = (attributeId: string) => {
    const selected = attributes.find((attr) => attr.id === attributeId);
    if (selected) {
      openValuesTab(selected.id, selected.name);
    }
    setQuickAttributeId('');
  };

  return (
    <div className="space-y-4">
      {/* Context + Quick Switch */}
      <div className="grid gap-4 lg:grid-cols-[2fr,1fr]">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-500">Product coverage</p>
          <h2 className="mt-1 text-lg font-semibold text-gray-900">Attribute distribution</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {summaryList.map((summary) => (
              <span
                key={summary.id}
                className="inline-flex items-center rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-medium text-gray-700"
              >
                <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-indigo-500" />
                {summary.name}
                <span className="ml-2 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-gray-900">
                  {summary.count}
                </span>
              </span>
            ))}
            {summaryList.length === 0 && (
              <span className="text-sm text-gray-500">No attributes found on this page.</span>
            )}
          </div>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-500">Quick access</p>
          <h2 className="mt-1 text-lg font-semibold text-gray-900">Open attribute values</h2>
          <div className="mt-3 space-y-2">
            <label className="text-xs font-medium text-gray-500" htmlFor="quick-attribute">
              Select attribute
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <CustomSelect
                options={[
                  { value: '', label: 'Choose attribute…' },
                  ...attributes.map(attr => ({ value: attr.id, label: attr.name })),
                ]}
                value={quickAttributeId}
                onChange={setQuickAttributeId}
                placeholder="Choose attribute…"
                className="flex-1"
                searchable={attributes.length > 10}
              />
              <button
                type="button"
                onClick={() => quickAttributeId && handleQuickSelect(quickAttributeId)}
                disabled={!quickAttributeId}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition enabled:hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-gray-200"
              >
                Open
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="border-b border-gray-200 bg-white">
        <nav className="-mb-px flex space-x-1 overflow-x-auto" aria-label="Tabs">
          {tabs.map((tab) => (
            <div
              key={tab.id}
              className={`
                group relative flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors
                ${
                  activeTab === tab.id
                    ? 'border-indigo-500 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
                }
              `}
            >
              <button
                onClick={() => setActiveTab(tab.id)}
                className="flex items-center gap-2"
              >
                <span>{tab.label}</span>
              </button>
              {tab.id !== 'list' && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    closeTab(tab.id);
                  }}
                  className="ml-1 rounded p-0.5 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-gray-100"
                  title="Close tab"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="min-h-[400px]">
        {activeTab === 'list' && (
          <AttributeManagement 
            attributes={attributes}
            totalPages={totalPages}
            currentPage={currentPage}
            onOpenValues={openValuesTab}
            onOpenEdit={openEditTab}
          />
        )}
        {tabs
          .filter((tab) => tab.id !== 'list')
          .map((tab) => (
            <div
              key={tab.id}
              className={activeTab === tab.id ? 'block' : 'hidden'}
            >
              {tab.type === 'values' && tab.attributeId && (
                <div className="space-y-6">
                  {loadingAttributes.has(tab.attributeId) ? (
                    <div className="flex items-center justify-center rounded-xl border border-gray-200 bg-white p-12">
                      <div className="text-center">
                        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600"></div>
                        <p className="mt-4 text-sm text-gray-500">Loading attribute values...</p>
                      </div>
                    </div>
                  ) : attributeData[tab.attributeId] ? (
                    <>
                      <div>
                        <h2 className="text-2xl font-bold text-gray-900">
                          Manage Values: {tab.attributeName}
                        </h2>
                        <p className="mt-1 text-sm text-gray-500">
                          Add and manage predefined values for this attribute. Suppliers can only select from these values.
                        </p>
                      </div>
                      <AttributeValuesManagement attribute={attributeData[tab.attributeId]} />
                    </>
                  ) : (
                    <div className="rounded-xl border border-gray-200 bg-white p-6">
                      <p className="text-red-600">Failed to load attribute</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
      </div>
    </div>
  );
}

