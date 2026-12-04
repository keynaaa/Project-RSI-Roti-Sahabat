import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'Roti Sahabat API',
    health: '/api/health',
  });
}
