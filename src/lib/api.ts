import { useAuthStore } from '@/store/useAuthStore';

export async function fetcher<T = any>(url: string): Promise<T> {
  const headers: Record<string, string> = {
    'Accept': 'application/json',
  };

  const token =
    typeof window !== 'undefined'
      ? localStorage.getItem('token_auth') || useAuthStore.getState().token
      : null;
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    headers,
    credentials: 'include',
  });

  let json: any = null;
  try {
    json = await res.json();
  } catch {
    if (!res.ok) {
      throw new Error(`HTTP Error ${res.status}: Gagal memuat data dari server`);
    }
    return {} as T;
  }

  if (!res.ok) {
    if (res.status === 401 && json?.kode === 'ERR-AUTH-03' && typeof window !== 'undefined') {
      useAuthStore.getState().clearAuth();
    }
    const error = new Error(json?.pesan || json?.error || `Error ${res.status}: Terjadi kesalahan`);
    (error as any).kode = json?.kode;
    (error as any).status = res.status;
    throw error;
  }

  return json.data !== undefined ? json.data : json;
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<{ data?: T; pesan?: string; status: 'success' | 'error'; kode?: string }> {
  const url = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

  const defaultHeaders: Record<string, string> = {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
  };

  const token =
    typeof window !== 'undefined'
      ? localStorage.getItem('token_auth') || useAuthStore.getState().token
      : null;
  if (token) {
    defaultHeaders['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
    credentials: 'include',
  });

  let json: any = null;
  try {
    json = await res.json();
  } catch {
    if (!res.ok) {
      throw new Error(`HTTP Error ${res.status}: Gagal memproses permintaan`);
    }
    return { status: 'error', pesan: 'Format balasan server tidak valid' };
  }

  if (!res.ok) {
    if (res.status === 401 && json?.kode === 'ERR-AUTH-03' && typeof window !== 'undefined') {
      useAuthStore.getState().clearAuth();
    }
    const error = new Error(json?.pesan || json?.error || 'Gagal memproses permintaan');
    (error as any).kode = json?.kode;
    (error as any).status = res.status;
    throw error;
  }

  return json;
}

export async function uploadGambar(
  endpoint: string,
  file: File,
  extraFields?: Record<string, string>
): Promise<{ url: string; buktiPembayaran?: string }> {
  const url = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const formData = new FormData();
  formData.append('file', file);
  if (extraFields) {
    for (const [k, v] of Object.entries(extraFields)) {
      formData.append(k, v);
    }
  }

  const headers: Record<string, string> = {};
  const token =
    typeof window !== 'undefined'
      ? localStorage.getItem('token_auth') || useAuthStore.getState().token
      : null;
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: formData,
    credentials: 'include',
  });

  let json: any = null;
  try {
    json = await res.json();
  } catch {
    throw new Error(`HTTP Error ${res.status}: Gagal mengunggah file`);
  }

  if (!res.ok || json?.status !== 'success') {
    if (res.status === 401 && json?.kode === 'ERR-AUTH-03' && typeof window !== 'undefined') {
      useAuthStore.getState().clearAuth();
    }
    throw new Error(json?.pesan || json?.error || 'Gagal mengunggah gambar');
  }

  return json.data;
}