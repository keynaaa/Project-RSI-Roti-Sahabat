'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

// Fitur Profil Toko dinonaktifkan sementara (kode asli disimpan sebagai komentar di bawah).
export default function ProfilTokoPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/admin');
  }, [router]);
  return null;
}

// import React, { useState, useEffect } from 'react';
// import useSWR from 'swr';
// import { useForm } from 'react-hook-form';
// import { zodResolver } from '@hookform/resolvers/zod';
// import * as z from 'zod';
// import { Store, MapPin, Phone, User, CheckCircle2, AlertCircle, Save, ShieldAlert, Lock } from 'lucide-react';
// import { fetcher, apiRequest } from '@/lib/api';
// import { hanyaAngka } from '@/lib/utils';
// import { useAuthStore } from '@/store/useAuthStore';
// import { Button } from '@/components/ui/Button';
//
// const profilSchema = z.object({
//   namaCabang: z.string().min(3, 'Nama toko minimal 3 karakter').max(100),
//   alamat: z.string().min(5, 'Alamat toko wajib diisi').max(255),
//   noTelepon: z.string().regex(/^\d{8,20}$/, 'Nomor telepon wajib berupa angka (8â€“20 digit)'),
//   namaPenanggungJawab: z.string().min(2, 'Nama penanggung jawab wajib diisi').max(100),
// });
//
// type ProfilFormValues = z.infer<typeof profilSchema>;
//
// export default function ProfilTokoPage() {
//   const { user } = useAuthStore();
//   const isOwner = user?.peran === 'Owner' || user?.peran === 'Super Admin';
//
//   const [suksesPesan, setSuksesPesan] = useState('');
//   const [errorPesan, setErrorPesan] = useState('');
//   const [loading, setLoading] = useState(false);
//
//   const { data: profilData, isLoading, mutate } = useSWR<any>(
//     '/api/admin/profil-toko',
//     fetcher
//   );
//
//   const {
//     register,
//     handleSubmit,
//     reset,
//     formState: { errors },
//   } = useForm<ProfilFormValues>({
//     resolver: zodResolver(profilSchema),
//     defaultValues: {
//       namaCabang: '',
//       alamat: '',
//       noTelepon: '',
//       namaPenanggungJawab: '',
//     },
//   });
//
//   useEffect(() => {
//     if (profilData) {
//       reset({
//         namaCabang: profilData.namaCabang || '',
//         alamat: profilData.alamat || '',
//         noTelepon: hanyaAngka(profilData.noTelepon || ''),
//         namaPenanggungJawab: profilData.namaPenanggungJawab || '',
//       });
//     }
//   }, [profilData, reset]);
//
//   const onSubmit = async (data: ProfilFormValues) => {
//     if (!isOwner) {
//       setErrorPesan('Akses ditolak: Hanya Owner yang berhak mengubah informasi toko.');
//       return;
//     }
//
//     setLoading(true);
//     setSuksesPesan('');
//     setErrorPesan('');
//
//     try {
//       const res = await apiRequest('/api/admin/profil-toko', {
//         method: 'PUT',
//         body: JSON.stringify(data),
//       });
//
//       if (res.status === 'success') {
//         setSuksesPesan('Profil toko berhasil diperbarui!');
//         mutate();
//         setTimeout(() => setSuksesPesan(''), 4000);
//       } else {
//         setErrorPesan(res.pesan || 'Gagal memperbarui profil toko');
//       }
//     } catch (err: any) {
//       setErrorPesan(err.message || 'Terjadi kesalahan saat menyimpan profil');
//     } finally {
//       setLoading(false);
//     }
//   };
//
//   return (
//     <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
//       <div>
//         <h1 className="text-3xl font-black italic text-primary">Informasi & Profil Toko</h1>
//         <p className="text-sm text-neutral-muted">
//           Identitas resmi toko, alamat operasional, dan nomor kontak Roti Sahabat.
//         </p>
//       </div>
//
//       {!isOwner && (
//         <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-sm flex items-start gap-3">
//           <Lock className="w-5 h-5 shrink-0 text-amber-600 mt-0.5" />
//           <div>
//             <p className="font-bold">Mode Hanya Lihat (Read-Only)</p>
//             <p className="text-xs text-amber-700 mt-0.5">
//               Anda masuk sebagai <strong>Staff ({user?.namaLengkap})</strong>. Hak mengubah informasi toko hanya dimiliki oleh akun <strong>Owner</strong>.
//             </p>
//           </div>
//         </div>
//       )}
//
//       {suksesPesan && (
//         <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-center gap-2">
//           <CheckCircle2 className="w-4 h-4 shrink-0" />
//           <span>{suksesPesan}</span>
//         </div>
//       )}
//
//       {errorPesan && (
//         <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2">
//           <AlertCircle className="w-4 h-4 shrink-0" />
//           <span>{errorPesan}</span>
//         </div>
//       )}
//
//       <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
//         {/* Ringkasan Kartu Identitas Toko */}
//         <div className="p-6 rounded-3xl bg-white border border-tertiary-dark space-y-4">
//           <div className="w-16 h-16 rounded-2xl bg-primary text-white flex items-center justify-center font-black text-3xl shadow-md mx-auto">
//             ðŸž
//           </div>
//           <div className="text-center space-y-1">
//             <h3 className="font-black italic text-primary text-lg">
//               {profilData?.namaCabang || 'Toko Roti Sahabat'}
//             </h3>
//             <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200 inline-block">
//               Status: {profilData?.statusCabang || 'Aktif'}
//             </span>
//           </div>
//
//           <div className="pt-3 border-t border-tertiary-dark text-xs space-y-2 text-neutral">
//             <div>
//               <span className="text-neutral-muted block text-[11px]">Kode Cabang</span>
//               <strong className="text-primary text-sm">{profilData?.kodeCabang || 'CBG001'}</strong>
//             </div>
//             <div>
//               <span className="text-neutral-muted block text-[11px]">Penanggung Jawab</span>
//               <span className="font-semibold">{profilData?.namaPenanggungJawab || '-'}</span>
//             </div>
//             <div>
//               <span className="text-neutral-muted block text-[11px]">Kontak Resmi</span>
//               <span className="font-semibold">{profilData?.noTelepon || '-'}</span>
//             </div>
//           </div>
//         </div>
//
//         {/* Formulir Profil Toko */}
//         <div className="md:col-span-2 p-6 sm:p-8 rounded-3xl bg-white border border-tertiary-dark shadow-sm">
//           {isLoading ? (
//             <div className="py-12 text-center text-sm text-neutral-muted">Memuat data profil...</div>
//           ) : (
//             <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
//               <div>
//                 <label className="text-xs font-bold text-neutral block mb-1">
//                   Nama Toko / Cabang {isOwner && '*'}
//                 </label>
//                 <div className="relative">
//                   <Store className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-muted" />
//                   <input
//                     type="text"
//                     disabled={!isOwner}
//                     {...register('namaCabang')}
//                     className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-tertiary-dark text-sm focus:ring-1 focus:ring-primary focus:outline-none disabled:bg-neutral-light disabled:cursor-not-allowed"
//                   />
//                 </div>
//                 {errors.namaCabang && (
//                   <span className="text-xs text-rose-600 mt-1 block">
//                     {errors.namaCabang.message}
//                   </span>
//                 )}
//               </div>
//
//               <div>
//                 <label className="text-xs font-bold text-neutral block mb-1">
//                   Penanggung Jawab Toko {isOwner && '*'}
//                 </label>
//                 <div className="relative">
//                   <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-muted" />
//                   <input
//                     type="text"
//                     disabled={!isOwner}
//                     {...register('namaPenanggungJawab')}
//                     className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-tertiary-dark text-sm focus:ring-1 focus:ring-primary focus:outline-none disabled:bg-neutral-light disabled:cursor-not-allowed"
//                   />
//                 </div>
//                 {errors.namaPenanggungJawab && (
//                   <span className="text-xs text-rose-600 mt-1 block">
//                     {errors.namaPenanggungJawab.message}
//                   </span>
//                 )}
//               </div>
//
//               <div>
//                 <label className="text-xs font-bold text-neutral block mb-1">
//                   Nomor Telepon / WhatsApp Resmi {isOwner && '*'}
//                 </label>
//                 <div className="relative">
//                   <Phone className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-muted" />
//                   <input
//                     type="text"
//                     inputMode="numeric"
//                     pattern="[0-9]*"
//                     maxLength={20}
//                     disabled={!isOwner}
//                     {...register('noTelepon', {
//                       onChange: (e) => {
//                         e.target.value = hanyaAngka(e.target.value);
//                       },
//                     })}
//                     className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-tertiary-dark text-sm focus:ring-1 focus:ring-primary focus:outline-none disabled:bg-neutral-light disabled:cursor-not-allowed"
//                   />
//                 </div>
//                 {errors.noTelepon && (
//                   <span className="text-xs text-rose-600 mt-1 block">
//                     {errors.noTelepon.message}
//                   </span>
//                 )}
//               </div>
//
//               <div>
//                 <label className="text-xs font-bold text-neutral block mb-1">
//                   Alamat Lengkap Toko {isOwner && '*'}
//                 </label>
//                 <div className="relative">
//                   <MapPin className="w-4 h-4 absolute left-3.5 top-3 text-neutral-muted" />
//                   <textarea
//                     rows={3}
//                     disabled={!isOwner}
//                     {...register('alamat')}
//                     className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-tertiary-dark text-sm focus:ring-1 focus:ring-primary focus:outline-none disabled:bg-neutral-light disabled:cursor-not-allowed"
//                   />
//                 </div>
//                 {errors.alamat && (
//                   <span className="text-xs text-rose-600 mt-1 block">
//                     {errors.alamat.message}
//                   </span>
//                 )}
//               </div>
//
//               {isOwner ? (
//                 <div className="pt-4 flex justify-end">
//                   <Button
//                     type="submit"
//                     variant="primary"
//                     size="md"
//                     className="gap-2 shadow-sm"
//                     disabled={loading}
//                   >
//                     <Save className="w-4 h-4" />
//                     <span>{loading ? 'Menyimpan...' : 'Simpan Profil Toko'}</span>
//                   </Button>
//                 </div>
//               ) : (
//                 <div className="pt-4 text-right text-xs text-neutral-muted italic">
//                   * Hanya Owner yang dapat menyimpan perubahan informasi toko.
//                 </div>
//               )}
//             </form>
//           )}
//         </div>
//       </div>
//     </div>
//   );
// }
