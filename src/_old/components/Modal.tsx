import React from 'react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export function Modal({ isOpen, onClose, title, children, size = 'md' }: ModalProps) {
  if (!isOpen) return null;

  const sizeClasses = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div className="modal-overlay" onClick={handleOverlayClick}>
      <div className={`modal-content ${sizeClasses[size]} w-full`}>
        <div
          className={`${title ? 'pb-4' : 'pb-0'} flex items-center gap-3`}
          style={{ borderBottom: title ? '1px solid rgba(36, 56, 108, 0.28)' : 'none' }}
        >
          {title && (
            <h2 className="text-lg font-semibold text-slate-100">{title}</h2>
          )}
          <button
            onClick={onClose}
            className="ml-auto inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-slate-300 transition-colors duration-200 hover:border-primary-500/35 hover:text-slate-50"
            style={{ border: '1px solid rgba(36, 58, 108, 0.3)' }}
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <div className="mt-6">
          {children}
        </div>
      </div>
    </div>
  );
}
