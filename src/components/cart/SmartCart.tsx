'use client';

import { useState, useEffect } from 'react';
import { Cart } from './index';
import { ApiCart } from './ApiCart';
import { useAuth } from '@/components/auth/AuthProvider';

interface SmartCartProps {
  buttonClassName?: string;
}

export function SmartCart({ buttonClassName }: SmartCartProps) {
  const { authenticated, loading } = useAuth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || loading) {
    // Show regular cart while loading to avoid flash
    return <Cart buttonClassName={buttonClassName} />;
  }

  // Use API cart for authenticated users, regular cart for guests
  if (authenticated) {
    return <ApiCart buttonClassName={buttonClassName} />;
  }

  return <Cart buttonClassName={buttonClassName} />;
}

