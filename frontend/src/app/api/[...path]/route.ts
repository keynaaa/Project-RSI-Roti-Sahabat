import { NextRequest } from 'next/server';
import { proxyKeBackend } from '@/lib/backendProxy';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  return proxyKeBackend(req);
}

export async function POST(req: NextRequest) {
  return proxyKeBackend(req);
}

export async function PUT(req: NextRequest) {
  return proxyKeBackend(req);
}

export async function PATCH(req: NextRequest) {
  return proxyKeBackend(req);
}

export async function DELETE(req: NextRequest) {
  return proxyKeBackend(req);
}

export async function OPTIONS(req: NextRequest) {
  return proxyKeBackend(req);
}
