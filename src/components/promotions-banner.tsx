'use client';

import { useSiteData } from '@/contexts/site-data-context';
import { promotionService } from '@/services/promotion-service';
import { useMemo } from 'react';

export function PromotionsBanner() {
  const { data: siteData } = useSiteData();
  const promotions = (siteData as any)?.promotions || [];

  const activePromotions = useMemo(() => {
    return promotionService.getActivePromotions(promotions);
  }, [promotions]);

  if (activePromotions.length === 0) {
    return null;
  }

  return (
    <div className="bg-gradient-to-r from-primary/10 to-primary/5 border-b border-primary/20 py-3 px-4">
      <div className="container mx-auto">
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 text-sm sm:text-base">
          <span className="font-semibold text-primary">Special Offers:</span>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {activePromotions.map((promotion) => (
              <div
                key={promotion.code}
                className="flex items-center gap-2 bg-background/80 dark:bg-background/60 px-3 py-1.5 rounded-full border border-primary/30"
              >
                <span className="font-medium text-foreground">
                  {promotion.title}
                </span>
                {promotion.description && (
                  <span className="text-muted-foreground text-xs sm:text-sm hidden sm:inline">
                    - {promotion.description}
                  </span>
                )}
                <span className="font-mono text-xs bg-primary/10 text-primary px-2 py-0.5 rounded">
                  {promotion.code}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}



