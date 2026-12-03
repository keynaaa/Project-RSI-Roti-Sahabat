import { prisma } from '../db';
import { Prisma } from '@prisma/client';

export class PenggunaRepository {
  async cariBerdasarkanUsername(username: string) {
    return prisma.pengguna.findUnique({
      where: { Username: username },
      include: {
        Peran: true,
      },
    });
  }

  async cariBerdasarkanId(id: number) {
    return prisma.pengguna.findUnique({
      where: { Id_Pengguna: id },
      include: {
        Peran: true,
      },
    });
  }

  async cariBerdasarkanUsernameAtauEmail(identifier: string) {
    return prisma.pengguna.findFirst({
      where: {
        OR: [{ Username: identifier }, { Email: identifier }],
      },
      include: {
        Peran: true,
      },
    });
  }

  async cariBerdasarkanEmail(email: string) {
    return prisma.pengguna.findUnique({
      where: { Email: email },
      include: {
        Peran: true,
      },
    });
  }

  async buatPelanggan(data: {
    nama: string;
    username: string;
    email: string;
    passwordHash: string;
    noTelp: string;
  }) {
    return prisma.$transaction(async (tx) => {
      const pengguna = await tx.pengguna.create({
        data: {
          Nama_Pengguna: data.nama,
          Username: data.username,
          Email: data.email,
          Password_Hash: data.passwordHash,
          No_Telp: data.noTelp,
          Status_Aktif: true,
          Peran: {
            create: {
              Nama_Peran: 'Customer',
              Deskripsi_Peran: 'Pelanggan toko Roti Sahabat',
              Status_Aktif: true,
            },
          },
        },
        include: {
          Peran: true,
        },
      });

      await tx.pelanggan.create({
        data: {
          Nama_Pelanggan: data.nama,
          Jenis_Pelanggan: 'Terdaftar',
          No_Telp: data.noTelp,
        },
      });

      return pengguna;
    });
  }

  async perbaruiProfil(
    idPengguna: number,
    data: { nama?: string; noTelp?: string; email?: string; passwordHash?: string }
  ) {
    const updateData: Prisma.PenggunaUpdateInput = {
      Tanggal_Diubah: new Date(),
    };
    if (data.nama !== undefined) updateData.Nama_Pengguna = data.nama;
    if (data.noTelp !== undefined) updateData.No_Telp = data.noTelp;
    if (data.email !== undefined) updateData.Email = data.email;
    if (data.passwordHash !== undefined) updateData.Password_Hash = data.passwordHash;

    return prisma.pengguna.update({
      where: { Id_Pengguna: idPengguna },
      data: updateData,
      include: { Peran: true },
    });
  }
}

export class AuditRepository {
  async catat(
    txOrDb: Prisma.TransactionClient | typeof prisma,
    jenisAktivitas: string,
    idPengguna?: number | null,
    namaTabel?: string,
    idData?: number,
    dataSebelum?: string,
    dataSesudah?: string,
    deskripsi?: string,
    ip?: string
  ) {
    try {
      await (txOrDb as any).auditLog.create({
        data: {
          Id_Pengguna: idPengguna,
          Jenis_Aktivitas: jenisAktivitas,
          Nama_Tabel: namaTabel,
          Id_Data: idData,
          Data_Sebelum: dataSebelum,
          Data_Sesudah: dataSesudah,
          Deskripsi_Aktivitas: deskripsi,
          Alamat_IP: ip ?? '127.0.0.1',
          Status_Aktivitas: 'Berhasil',
        },
      });
    } catch (e) {
      console.error("Gagal mencatat audit log:", e);
    }
  }

  async daftar(filter?: { limit?: number; jenisAktivitas?: string }) {
    const where: Prisma.AuditLogWhereInput = {};
    if (filter?.jenisAktivitas) {
      where.Jenis_Aktivitas = filter.jenisAktivitas;
    }

    return prisma.auditLog.findMany({
      where,
      orderBy: { Id_Audit_Log: 'desc' },
      take: filter?.limit || 50,
      include: {
        Pengguna: {
          select: { Id_Pengguna: true, Nama_Pengguna: true, Username: true },
        },
      },
    });
  }
}
