// NextAuth.js API Route Handler
// Handles all NextAuth.js requests

import NextAuth from 'next-auth';
import { authOptions } from '@/lib/auth/config';

// NextAuth returns a handler object. Cast to any so it satisfies Next.js RouteHandlerConfig typing.
const handler: any = NextAuth(authOptions);

export const GET: any = handler;
export const POST: any = handler;
