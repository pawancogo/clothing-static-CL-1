'use server';

import { redirect } from 'next/navigation';
import { getAuthTokenFromServer } from './server';
import { verifyToken } from './jwt';
import { userHasAdminRole, userHasSupplierRole } from './roles';

export async function requireCustomerSession(redirectPath = '/customer') {
  const token = await getAuthTokenFromServer();

  if (!token) {
    redirect(`/auth/login?accountType=customer&redirectTo=${encodeURIComponent(redirectPath)}`);
  }

  const payload = verifyToken(token);

  if (!payload) {
    redirect(`/auth/login?accountType=customer&redirectTo=${encodeURIComponent(redirectPath)}`);
  }

  if (userHasAdminRole(payload.roles)) {
    redirect('/admin');
  }

  if (userHasSupplierRole(payload.roles)) {
    redirect('/supplier');
  }

  if (!payload.emailVerified) {
    redirect(`/auth/verify?email=${encodeURIComponent(payload.email)}&type=customer`);
  }

  return payload;
}


