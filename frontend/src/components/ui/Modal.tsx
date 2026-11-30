import React from 'react';
import { X } from 'lucide-react';
import { Button } from './Button';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export function Modal({ isOpen, onClose, title, children }: ModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-tertiary-dark">
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-tertiary-dark">
          <h3 className="text-xl font-bold text-primary italic">{title}</h3>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Tutup">
            <X className="w-5 h-5 text-neutral" />
          </Button>
        </div>
        <div>{children}</div>
      </div>
    </div>
  );
}
