import { NextRequest } from 'next/server';
import { proxyKeBackend } from '@/lib/backendProxy';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  return proxyKeBackend(req);
}
