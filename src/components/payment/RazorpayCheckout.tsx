'use client';

/**
 * Razorpay Checkout Component
 * Handles client-side Razorpay payment integration
 */

import { useEffect } from 'react';
import Script from 'next/script';

declare global {
  interface Window {
    Razorpay: any;
  }
}

interface RazorpayCheckoutProps {
  clientOptions: Record<string, any>;
  onSuccess: (response: any) => void;
  onError: (error: any) => void;
  onClose?: () => void;
}

export function RazorpayCheckout({
  clientOptions,
  onSuccess,
  onError,
  onClose,
}: RazorpayCheckoutProps) {
  useEffect(() => {
    if (typeof window !== 'undefined' && window.Razorpay && clientOptions) {
      const options = {
        ...clientOptions,
        handler: onSuccess,
        modal: {
          ondismiss: onClose,
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();

      return () => {
        // Cleanup if component unmounts
        if (razorpay && typeof razorpay.close === 'function') {
          razorpay.close();
        }
      };
    }
  }, [clientOptions, onSuccess, onError, onClose]);

  return (
    <Script
      src="https://checkout.razorpay.com/v1/checkout.js"
      strategy="lazyOnload"
      onLoad={() => {
        // Script loaded, trigger payment
        if (typeof window !== 'undefined' && window.Razorpay && clientOptions) {
          const options = {
            ...clientOptions,
            handler: onSuccess,
            modal: {
              ondismiss: onClose,
            },
          };

          const razorpay = new window.Razorpay(options);
          razorpay.open();
        }
      }}
    />
  );
}

