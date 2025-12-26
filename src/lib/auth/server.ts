'use server';

import { cookies, headers } from "next/headers";
import { getAuthTokenFromCookies } from './cookie-names';

export async function getAuthTokenFromServer(): Promise<string | undefined> {
  const cookieStore = await cookies();
  const cookieGetter = cookieStore?.get?.bind(cookieStore);
  
  // Try all cookie names (priority: admin > supplier > user)
  if (typeof cookieGetter === "function") {
    const adminToken = cookieGetter("auth-token-admin")?.value;
    if (adminToken) return adminToken;
    
    const supplierToken = cookieGetter("auth-token-supplier")?.value;
    if (supplierToken) return supplierToken;
    
    const userToken = cookieGetter("auth-token-user")?.value;
    if (userToken) return userToken;
  }

  const headerStore = await headers();
  const headerGetter = headerStore?.get?.bind(headerStore);
  if (typeof headerGetter !== "function") {
    return undefined;
  }

  const cookieHeader = headerGetter("cookie");
  if (!cookieHeader) {
    return undefined;
  }

  // Use helper to get token from any cookie (priority: admin > supplier > user)
  return getAuthTokenFromCookies(cookieHeader) || undefined;
}


