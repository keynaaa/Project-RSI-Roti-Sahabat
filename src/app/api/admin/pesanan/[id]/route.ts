import { NextRequest, NextResponse } from 'next/server';
import { PesananService } from '@/server/services/PesananService';
import { cekPeran } from '@/server/http/authMiddleware';
import { tanganiGalat } from '@/server/http/tanganiGalat';

const pesananService = new PesananService();

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const sesi = cekPeran(req, ['Owner']);
    const { id: idStr } = await params;
    const id = parseInt(idStr, 10);

    const hasil = await pesananService.hapusPesananMasuk(id, sesi);

    return NextResponse.json({
      status: 'success',
      pesan: hasil.message,
      data: hasil,
    });
  } catch (error) {
    return tanganiGalat(error);
  }
}
