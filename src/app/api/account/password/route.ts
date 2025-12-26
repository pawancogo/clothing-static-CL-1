import { NextRequest } from 'next/server';
import { handlePasswordChange } from '@/lib/server/account';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  return handlePasswordChange(request);
}



