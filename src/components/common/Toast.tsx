import React, { useEffect, useState } from 'react';
import { Check, AlertCircle, Trash2 } from 'lucide-react';

export interface ToastItem {
  id: string;
  message: string;
  tone?: 'cyan' | 'crimson' | 'neutral';
}

type Listener = (toast: ToastItem) => void;
const listeners = new Set<Listener>();

export function notifyToast(message: string, tone: 'cyan' | 'crimson' | 'neutral' = 'cyan') {
  const item: ToastItem = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    message,
    tone
  };
  listeners.forEach((fn) => fn(item));
}

export const ToastContainer: React.FC<{ theme?: 'dark' | 'light' }> = ({ theme = 'dark' }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const isLight = theme === 'light';

  useEffect(() => {
    const handler: Listener = (item) => {
      setToasts((prev) => [...prev.slice(-2), item]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== item.id));
      }, 2800);
    };
    listeners.add(handler);
    return () => {
      listeners.delete(handler);
    };
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 pointer-events-none max-w-[92vw]">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto px-3.5 py-2.5 rounded-xl border shadow-2xl flex items-center gap-2.5 text-xs font-mono transition-all ${
            isLight
              ? 'bg-[#FFFDF7] border-[#DFD2B8] text-[#231B12]'
              : 'bg-[#131722] border-[#222838] text-[#F4F7FA]'
          }`}
        >
          {t.tone === 'crimson' ? (
            <Trash2 className="w-3.5 h-3.5 text-[#E51A24] shrink-0" />
          ) : t.tone === 'cyan' ? (
            <Check className="w-3.5 h-3.5 text-[#1CC8FF] shrink-0" />
          ) : (
            <AlertCircle className="w-3.5 h-3.5 text-[#9AA4B2] shrink-0" />
          )}
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
};
