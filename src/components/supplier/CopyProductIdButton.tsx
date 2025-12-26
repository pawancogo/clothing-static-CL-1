'use client';

import { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface CopyProductIdButtonProps {
  productId: string;
  variant?: 'button' | 'text';
}

export function CopyProductIdButton({ productId, variant = 'text' }: CopyProductIdButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(productId);
      setCopied(true);
      toast.success('Product ID copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
      toast.error('Failed to copy Product ID');
    }
  };

  if (variant === 'button') {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={handleCopy}
        className="gap-2"
      >
        {copied ? (
          <>
            <Check className="h-4 w-4" />
            Copied
          </>
        ) : (
          <>
            <Copy className="h-4 w-4" />
            Copy ID
          </>
        )}
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <code className="text-xs font-mono text-gray-600 bg-gray-50 px-2 py-1 rounded border border-gray-200">
        {productId}
      </code>
      <button
        onClick={handleCopy}
        className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
        title="Copy Product ID"
      >
        {copied ? (
          <Check className="h-3 w-3 text-green-600" />
        ) : (
          <Copy className="h-3 w-3" />
        )}
      </button>
    </div>
  );
}


