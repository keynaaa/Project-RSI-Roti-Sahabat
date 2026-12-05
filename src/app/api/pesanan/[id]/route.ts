import { NextRequest, NextResponse } from 'next/server';
import { PesananService } from '@/server/services/PesananService';
import { cekPeran } from '@/server/http/authMiddleware';
import { tanganiGalat } from '@/server/http/tanganiGalat';

const pesananService = new PesananService();

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const sesi = cekPeran(req, ['Owner', 'Staff', 'Customer']);
    const { id: idStr } = await params;
    const id = parseInt(idStr, 10);
    const ringkasan = await pesananService.ambilRingkasan(id, sesi);

    return NextResponse.json({
      status: 'success',
      data: ringkasan,
    });
  } catch (error) {
    return tanganiGalat(error);
  }
}
