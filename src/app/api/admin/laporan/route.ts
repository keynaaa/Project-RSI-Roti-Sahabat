import { NextRequest, NextResponse } from 'next/server';
import { LaporanService, PeriodePilihan } from '@/server/services/LaporanService';
import { cekPeran } from '@/server/http/authMiddleware';
import { tanganiGalat } from '@/server/http/tanganiGalat';

const laporanService = new LaporanService();

export async function GET(req: NextRequest) {
  try {
    // Only Owner is authorized (AC-06, PRD section 5 & 6.12)
    cekPeran(req, ['Owner']);

    const { searchParams } = new URL(req.url);
    const periode = searchParams.get('periode') as PeriodePilihan | null;
    const awalStr = searchParams.get('awal');
    const akhirStr = searchParams.get('akhir');

    let laporan;
    if (awalStr) {
      // Overloading call with Date, Date (PRD 12.5, AC-33)
      const targetAkhirStr = akhirStr || awalStr;
      let awal: Date;
      let akhir: Date;

      if (/^\d{4}-\d{2}-\d{2}$/.test(awalStr)) {
        const [y1, m1, d1] = awalStr.split('-').map(Number);
        awal = new Date(y1, m1 - 1, d1, 0, 0, 0, 0);
      } else {
        awal = new Date(awalStr);
      }

      if (/^\d{4}-\d{2}-\d{2}$/.test(targetAkhirStr)) {
        const [y2, m2, d2] = targetAkhirStr.split('-').map(Number);
        akhir = new Date(y2, m2 - 1, d2, 23, 59, 59, 999);
      } else {
        akhir = new Date(targetAkhirStr);
        if (akhir.getHours() === 0 && akhir.getMinutes() === 0 && akhir.getSeconds() === 0) {
          akhir.setHours(23, 59, 59, 999);
        }
      }

      laporan = await laporanService.ringkasan(awal, akhir);
    } else {
      // Overloading call with Periode enum (PRD 12.5, AC-33)
      laporan = await laporanService.ringkasan((periode || 'Bulanan') as PeriodePilihan);
    }

    return NextResponse.json({
      status: 'success',
      data: laporan.toDto(),
    });
  } catch (error) {
    return tanganiGalat(error);
  }
}
