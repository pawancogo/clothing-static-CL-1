'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

/**
 * Site Data Types (Database-driven)
 */
interface SiteSettings {
  siteName?: string;
  siteDescription?: string;
  currency?: string;
  [key: string]: any;
}

interface Collection {
  slug: string;
  title: string;
  description?: string;
  featured?: boolean;
  image?: string;
}

interface SiteData {
  settings: SiteSettings;
  collections: Collection[];
}

interface SiteDataContextType {
  data: SiteData | null;
  isLoading: boolean;
  error: string | null;
  refreshData: () => Promise<void>;
}

const SiteDataContext = createContext<SiteDataContextType | undefined>(undefined);

interface SiteDataProviderProps {
  children: ReactNode;
}

/**
 * Site Data Provider
 * Fetches site data from database APIs
 * Provides collections and settings to all child components
 */
export function SiteDataProvider({ children }: SiteDataProviderProps) {
  const [data, setData] = useState<SiteData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSiteData = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      // Fetch collections from categories API
      const collectionsResponse = await fetch('/api/categories/navigation', {
        credentials: 'include',
      });
      
      let collections: Collection[] = [];
      if (collectionsResponse.ok) {
        const collectionsData = await collectionsResponse.json();
        collections = (collectionsData.data || []).map((cat: any) => ({
          slug: cat.href?.replace('/collections/', '') || cat.id,
          title: cat.label,
          description: cat.description,
          featured: false,
          image: '',
        }));
      }

      // Default settings (can be extended with settings API later)
      const settings: SiteSettings = {
        siteName: 'Indian Clothing Store',
        siteDescription: 'Traditional & Modern Indian Clothing',
        currency: 'INR',
      };

      const siteData: SiteData = {
        settings,
        collections,
      };

      setData(siteData);
      console.log('✅ Site data loaded successfully from database');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load site data';
      setError(errorMessage);
      console.error('❌ Failed to load site data:', err);
      
      // Set empty data on error
      setData({
        settings: {
          siteName: 'Indian Clothing Store',
          siteDescription: 'Traditional & Modern Indian Clothing',
          currency: 'INR',
        },
        collections: [],
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Load data once on mount
  useEffect(() => {
    loadSiteData();
  }, []);

  const refreshData = async () => {
    await loadSiteData();
  };

  return (
    <SiteDataContext.Provider value={{ data, isLoading, error, refreshData }}>
      {children}
    </SiteDataContext.Provider>
  );
}

/**
 * Hook to access site data context
 */
export function useSiteData() {
  const context = useContext(SiteDataContext);
  if (context === undefined) {
    throw new Error('useSiteData must be used within a SiteDataProvider');
  }
  return context;
}
