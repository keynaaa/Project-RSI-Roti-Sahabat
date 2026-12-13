'use client';

import React from 'react';
import { AlertCircle, X } from 'lucide-react';

interface StickyErrorBannerProps {
  message?: string | null;
  onClose?: () => void;
  className?: string;
}

export function StickyErrorBanner({
  message,
  onClose,
  className = '',
}: StickyErrorBannerProps) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className={`sticky top-20 sm:top-24 z-30 p-4 rounded-2xl bg-rose-50/95 backdrop-blur-sm border border-rose-300 text-rose-700 text-xs sm:text-sm flex items-center justify-between gap-3 shadow-md ${className}`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <AlertCircle className="w-4 h-4 shrink-0" />
        <span className="font-semibold break-words">{message}</span>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-rose-100 text-rose-600 transition-colors shrink-0"
          aria-label="Tutup pesan error"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
