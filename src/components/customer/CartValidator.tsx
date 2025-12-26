'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, X, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';

interface ValidationIssue {
  type: 'out_of_stock' | 'price_changed' | 'unavailable' | 'stock_adjusted';
  cartItemId: string;
  productName: string;
  message: string;
  suggestedAction?: string;
  availableQuantity?: number;
  oldPrice?: number;
  newPrice?: number;
}

interface CartValidatorProps {
  onValidationComplete?: (isValid: boolean) => void;
  autoFix?: boolean;
}

export function CartValidator({ onValidationComplete, autoFix = false }: CartValidatorProps) {
  const router = useRouter();
  const [isValidating, setIsValidating] = useState(true);
  const [isValid, setIsValid] = useState(false);
  const [issues, setIssues] = useState<ValidationIssue[]>([]);
  const [isFixing, setIsFixing] = useState(false);
  const isMountedRef = useRef(true);
  const onValidationCompleteRef = useRef(onValidationComplete);
  const autoFixRef = useRef(autoFix);

  // Keep refs updated
  useEffect(() => {
    onValidationCompleteRef.current = onValidationComplete;
    autoFixRef.current = autoFix;
  }, [onValidationComplete, autoFix]);

  const validateCart = useCallback(async () => {
    if (!isMountedRef.current) return;
    
    try {
      setIsValidating(true);
      const response = await fetch('/api/customer/cart/validate', {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store', // Prevent caching to ensure fresh validation
      });

      if (!response.ok) {
        throw new Error('Failed to validate cart');
      }

      const result = await response.json();
      
      if (!isMountedRef.current) return;
      
      setIsValid(result.valid);
      setIssues(result.issues || []);

      if (result.issues && result.issues.length > 0) {
        // Show issues to user (only once)
        result.issues.forEach((issue: ValidationIssue) => {
          if (issue.type === 'out_of_stock' || issue.type === 'unavailable') {
            toast.error(issue.message, {
              description: issue.productName,
            });
          } else if (issue.type === 'stock_adjusted') {
            toast.warning(issue.message, {
              description: issue.productName,
            });
          }
        });

        // Auto-fix if enabled
        if (autoFixRef.current && result.issues.length > 0) {
          await fixCartIssues(result.issues);
        }
      }

      onValidationCompleteRef.current?.(result.valid);
    } catch (error) {
      if (!isMountedRef.current) return;
      console.error('Cart validation error:', error);
      toast.error('Failed to validate cart');
      onValidationCompleteRef.current?.(false);
    } finally {
      if (isMountedRef.current) {
        setIsValidating(false);
      }
    }
  }, []); // Empty deps - only run once, use refs for callbacks

  useEffect(() => {
    isMountedRef.current = true;
    validateCart();
    
    return () => {
      isMountedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run once on mount

  const fixCartIssues = async (issuesToFix: ValidationIssue[]) => {
    setIsFixing(true);
    try {
      for (const issue of issuesToFix) {
        if (issue.suggestedAction === 'remove') {
          // Remove item from cart
          await fetch(`/api/customer/cart/${issue.cartItemId}`, {
            method: 'DELETE',
            credentials: 'include',
          });
        } else if (issue.suggestedAction === 'adjust' && issue.availableQuantity !== undefined) {
          // Adjust quantity
          await fetch(`/api/customer/cart/${issue.cartItemId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ quantity: issue.availableQuantity }),
          });
        }
      }

      // Dispatch event to update cart UI instead of refreshing
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('cartUpdated'));
      }
      toast.success('Cart updated');
      
      // Re-validate cart after fixes
      await validateCart();
    } catch (error) {
      console.error('Error fixing cart issues:', error);
      toast.error('Failed to update cart');
    } finally {
      setIsFixing(false);
    }
  };

  const handleFixIssues = () => {
    fixCartIssues(issues);
  };

  if (isValidating) {
    return (
      <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <div className="flex items-center gap-2 text-blue-700">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-700"></div>
          <span className="text-sm">Validating cart...</span>
        </div>
      </div>
    );
  }

  if (isValid && issues.length === 0) {
    return (
      <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
        <div className="flex items-center gap-2 text-green-700">
          <CheckCircle className="h-4 w-4" />
          <span className="text-sm font-medium">Cart is valid and ready for checkout</span>
        </div>
      </div>
    );
  }

  if (issues.length > 0) {
    const criticalIssues = issues.filter(
      i => i.type === 'out_of_stock' || i.type === 'unavailable'
    );
    const warnings = issues.filter(i => i.type === 'stock_adjusted' || i.type === 'price_changed');

    return (
      <div className="mb-4 space-y-3">
        {criticalIssues.length > 0 && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h3 className="text-sm font-semibold text-red-900 mb-2">
                  Issues found in your cart
                </h3>
                <ul className="space-y-1 mb-3">
                  {criticalIssues.map((issue) => (
                    <li key={issue.cartItemId} className="text-sm text-red-700">
                      • {issue.productName}: {issue.message}
                    </li>
                  ))}
                </ul>
                <Button
                  onClick={handleFixIssues}
                  disabled={isFixing}
                  size="sm"
                  variant="destructive"
                  className="w-full sm:w-auto"
                >
                  {isFixing ? 'Fixing...' : 'Remove unavailable items'}
                </Button>
              </div>
            </div>
          </div>
        )}

        {warnings.length > 0 && (
          <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h3 className="text-sm font-semibold text-yellow-900 mb-2">
                  Cart updates needed
                </h3>
                <ul className="space-y-1 mb-3">
                  {warnings.map((issue) => (
                    <li key={issue.cartItemId} className="text-sm text-yellow-700">
                      • {issue.productName}: {issue.message}
                    </li>
                  ))}
                </ul>
                <Button
                  onClick={handleFixIssues}
                  disabled={isFixing}
                  size="sm"
                  variant="outline"
                  className="w-full sm:w-auto border-yellow-300 text-yellow-800 hover:bg-yellow-100"
                >
                  {isFixing ? 'Updating...' : 'Update cart'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return null;
}

