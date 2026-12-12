import React from 'react';
import { ShieldCheck, Truck, Store, LogOut, User } from 'lucide-react';
import { PALACIO_LOGO_URL, BRAND_INFO } from '../data/mockData';
import { RegisteredAccount } from '../types';
import { SyncBadge } from './SyncBadge';

interface BrandHeaderProps {
  online: boolean | null;
  currentUser: RegisteredAccount;
  activeMode: 'cliente' | 'admin';
  onChangeMode: (mode: 'cliente' | 'admin') => void;
  onLogout: () => void;
  cartCount: number;
  showCartButton: boolean;
  onOpenCart: () => void;
}

export const BrandHeader: React.FC<BrandHeaderProps> = ({
  online,
  currentUser,
  activeMode,
  onChangeMode,
  onLogout,
  cartCount,
  showCartButton,
  onOpenCart,
}) => {
  const isAdmin = currentUser.role === 'admin';

  return (
    <header className="glass-header sticky top-0 z-40 border-b border-[#FACC15]/25 bg-[#050505]/95 backdrop-blur-md">
      <div className="app-container mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        {/* Marca Palácio Bebidas */}
        <div className="flex items-center gap-3.5">
          <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-l-4 border-[#FACC15] bg-[#050505] p-1 shadow-lg shadow-[#FACC15]/15">
            <img
              src={PALACIO_LOGO_URL}
              alt="Palácio Bebidas"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display-condensed text-2xl font-extrabold uppercase tracking-wide text-[#FFFBEB]">
                Palácio <span className="text-[#FACC15]">Bebidas</span>
              </span>
              <span className="rounded-md border border-[#FACC15]/30 bg-[#FACC15]/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FEF08A]">
                {BRAND_INFO.subtitle}
              </span>
              <SyncBadge online={online} />
            </div>
            <p className="mt-0.5 text-[11px] font-medium text-[#FEF08A]/80">
              Bebidas • Congelados • Comes e Bebes •{' '}
              <span className="font-semibold text-[#FACC15]">{BRAND_INFO.author}</span>
            </p>
          </div>
        </div>

        {/* Navegação */}
        <div className="flex flex-wrap items-center gap-2.5">
          {isAdmin && (
            <div className="flex rounded-xl border border-[#FACC15]/25 bg-[#0D0D10] p-1">
              <button
                type="button"
                onClick={() => onChangeMode('cliente')}
                className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                  activeMode === 'cliente'
                    ? 'bg-[#FACC15] text-[#050505] shadow'
                    : 'text-[#FFFBEB]/80 hover:text-[#FACC15]'
                }`}
              >
                <Store className="h-3.5 w-3.5" />
                <span>Vitrine &amp; Delivery</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('admin')}
                className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                  activeMode === 'admin'
                    ? 'bg-[#FACC15] text-[#050505] shadow'
                    : 'text-[#FFFBEB]/80 hover:text-[#FACC15]'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Painel Administrador</span>
              </button>
            </div>
          )}

          <div className="flex items-center gap-2 rounded-xl border border-[#FACC15]/35 bg-[#FACC15]/15 px-3 py-2 text-xs">
            <User className="h-3.5 w-3.5 text-[#FACC15]" />
            <span className="font-semibold text-[#FFFBEB]">{currentUser.name}</span>
            <button
              type="button"
              onClick={onLogout}
              className="ml-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#FEF08A]/85 hover:text-[#FFFBEB]"
            >
              <LogOut className="h-3 w-3" />
              <span>Sair</span>
            </button>
          </div>

          {(!isAdmin ? showCartButton : true) && (
            <button
              type="button"
              onClick={onOpenCart}
              className="relative flex items-center gap-2 rounded-xl bg-[#FFFBEB] px-4 py-2 text-xs font-extrabold text-[#050505] shadow transition hover:bg-[#FACC15]"
            >
              <Truck className="h-4 w-4 text-[#CA8A04]" />
              <span>Sacola Delivery</span>
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#CA8A04] px-1.5 text-[11px] font-black text-[#FFFBEB]">
                {cartCount}
              </span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
