import { NextRequest } from 'next/server';

export function isSecureCookie(req: NextRequest): boolean {
  const forwardedProto = req.headers.get('x-forwarded-proto');
  if (forwardedProto) {
    return forwardedProto.split(',')[0].trim().toLowerCase() === 'https';
  }
  if (req.nextUrl?.protocol === 'https:') {
    return true;
  }
  return (process.env.NEXT_PUBLIC_APP_URL || '').trim().toLowerCase().startsWith('https://');
}

export function ambilIpKlien(req: NextRequest): string {
  const cfIp = req.headers.get('cf-connecting-ip');
  if (cfIp && cfIp.trim()) return cfIp.trim();

  const forwardedFor = req.headers.get('x-forwarded-for');
  if (forwardedFor && forwardedFor.trim()) {
    return forwardedFor.split(',')[0].trim();
  }

  return '127.0.0.1';
}
