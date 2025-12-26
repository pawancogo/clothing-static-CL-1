import { NextRequest } from 'next/server';
import { handleProfileUpdate } from '@/lib/server/account';

export const dynamic = 'force-dynamic';

export async function PUT(request: NextRequest) {
  return handleProfileUpdate(request);
}



