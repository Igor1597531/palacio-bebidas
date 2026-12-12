import React from 'react';
import { Cloud, CloudOff, Loader2 } from 'lucide-react';

interface SyncBadgeProps {
  /** true = conectado no Supabase; false = modo local; null = tentando conectar */
  online: boolean | null;
}

export const SyncBadge: React.FC<SyncBadgeProps> = ({ online }) => {
  if (online === null) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FACC15]/40 bg-[#FACC15]/10 px-2.5 py-1 text-[10px] font-bold text-[#FEF08A]">
        <Loader2 className="h-3 w-3 animate-spin" />
        <span>Conectando…</span>
      </span>
    );
  }
  if (online) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/50 bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
        <Cloud className="h-3 w-3" />
        <span>Online — Supabase conectado</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-2.5 py-1 text-[10px] font-bold text-[#FEF08A]/80">
      <CloudOff className="h-3 w-3" />
      <span>Modo local</span>
    </span>
  );
};
