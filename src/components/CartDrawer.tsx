import React, { useState, useEffect } from 'react';
import {
  X,
  Truck,
  MapPin,
  Trash2,
  Plus,
  Minus,
  CheckCircle2,
  KeyRound,
  Copy,
  Check,
} from 'lucide-react';
import { CartEntry, PaymentMethod } from '../types';
import { PALACIO_LOGO_URL } from '../data/mockData';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartEntry[];
  loggedClientName: string | null;
  loggedInviteCode: string | null;
  onRequireAuth: () => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  pixKey: string;
  deliveryFee: number;
  onCheckoutOrder: (payload: {
    customerName: string;
    address: string;
    neighborhood: string;
    paymentMethod: PaymentMethod;
    changeFor?: string;
  }) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  cart,
  loggedClientName,
  loggedInviteCode,
  onRequireAuth,
  onUpdateQty,
  onRemoveItem,
  onCheckoutOrder,
  pixKey,
  deliveryFee: deliveryFeeSetting,
}) => {
  const [customerName, setCustomerName] = useState(loggedClientName || '');
  const [address, setAddress] = useState('');
  const [neighborhood, setNeighborhood] = useState('Centro');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('PIX');
  const [changeFor, setChangeFor] = useState('');
  const [pixCopied, setPixCopied] = useState(false);
  const [placedMessage, setPlacedMessage] = useState<string | null>(null);

  useEffect(() => {
    if (loggedClientName) {
      setCustomerName(loggedClientName);
    }
  }, [loggedClientName]);

  if (!isOpen) return null;

  const subtotal = cart.reduce((sum, entry) => sum + entry.product.price * entry.quantity, 0);
  const deliveryFee = subtotal > 0 ? deliveryFeeSetting : 0;
  const total = subtotal + deliveryFee;

  const handleCopyPix = () => {
    navigator.clipboard?.writeText(pixKey);
    setPixCopied(true);
    setTimeout(() => setPixCopied(false), 2000);
  };

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loggedClientName) {
      onRequireAuth();
      return;
    }
    if (cart.length === 0 || !address.trim()) return;
    onCheckoutOrder({
      customerName: customerName.trim() || loggedClientName,
      address: address.trim(),
      neighborhood,
      paymentMethod,
      changeFor: paymentMethod === 'Dinheiro' ? changeFor.trim() : undefined,
    });
    setPlacedMessage('Pedido enviado para o delivery do Palácio Bebidas!');
    setAddress('');
    setChangeFor('');
    setTimeout(() => {
      setPlacedMessage(null);
      onClose();
    }, 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/80 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-md flex-col border-l border-[#FACC15]/25 bg-[#0D0D10] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#FACC15]/15 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#FACC15]/30 bg-[#050505] p-0.5">
              <img
                src={PALACIO_LOGO_URL}
                alt="Palácio Bebidas"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#FACC15]">
                <Truck className="h-3 w-3" />
                <span>Palácio Bebidas</span>
              </div>
              <h2 className="font-display-condensed text-xl font-extrabold uppercase tracking-wide text-[#FFFBEB]">
                Sacola &amp; Entrega Expressa
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#FEF08A]/70 hover:bg-white/10 hover:text-[#FFFBEB]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1">
          {cart.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#FACC15]/25 bg-[#050505] p-8 text-center">
              <p className="text-sm font-semibold text-[#FFFBEB]">Sua sacola está vazia</p>
              <p className="mt-1 text-xs text-[#FEF08A]/70">
                Escolha bebidas geladas, congelados ou comes e bebes na vitrine.
              </p>
            </div>
          ) : (
            cart.map(({ product, quantity }) => (
              <div
                key={product.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#050505] p-3.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-[#FFFBEB]">{product.name}</p>
                  <p className="mt-0.5 text-[11px] font-bold text-[#FACC15]">
                    R$ {(product.price * quantity).toFixed(2).replace('.', ',')} •{' '}
                    <span className="font-normal text-[#FEF08A]/70">{product.unitLabel}</span>
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onUpdateQty(product.id, -1)}
                    className="rounded-lg border border-white/15 p-1 text-[#FFFBEB] hover:bg-white/10"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-5 text-center font-mono text-xs font-bold text-[#FFFBEB]">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateQty(product.id, 1)}
                    disabled={quantity >= product.stock}
                    className="rounded-lg border border-white/15 p-1 text-[#FFFBEB] hover:bg-white/10 disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(product.id)}
                    className="ml-1 rounded-lg p-1 text-rose-400 hover:bg-rose-500/15"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handlePlaceOrder} className="mt-4 space-y-3 border-t border-[#FACC15]/15 pt-4">
          {!loggedClientName ? (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#FACC15]/40 bg-[#FACC15]/15 p-3 text-xs">
              <span className="font-semibold text-[#FEF08A]">
                Código de cliente necessário para concluir o pedido
              </span>
              <button
                type="button"
                onClick={onRequireAuth}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#FACC15] px-2.5 py-1 font-bold text-[#050505]"
              >
                <KeyRound className="h-3.5 w-3.5" /> Ativar
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-[#FACC15]/35 bg-[#FACC15]/15 px-3 py-2 text-xs text-[#FEF08A]">
              Cliente verificado: <strong className="text-[#FFFBEB]">{loggedClientName}</strong> ({loggedInviteCode})
            </div>
          )}

          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Nome de quem recebe"
            className="w-full rounded-xl border border-white/15 bg-[#050505] px-3.5 py-2 text-xs text-[#FFFBEB] outline-none focus:border-[#FACC15]"
          />

          <div className="grid grid-cols-3 gap-2">
            <div className="relative col-span-2">
              <MapPin className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#FACC15]" />
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required={cart.length > 0}
                placeholder="Rua, número, complemento"
                className="w-full rounded-xl border border-white/15 bg-[#050505] py-2 pl-8 pr-3 text-xs text-[#FFFBEB] outline-none focus:border-[#FACC15]"
              />
            </div>
            <select
              value={neighborhood}
              onChange={(e) => setNeighborhood(e.target.value)}
              className="rounded-xl border border-white/15 bg-[#050505] px-2.5 py-2 text-xs text-[#FFFBEB] outline-none focus:border-[#FACC15]"
            >
              <option value="Centro">Centro</option>
              <option value="Bom Pastor">Bom Pastor</option>
              <option value="Niterói">Niterói</option>
              <option value="Santa Clara">Santa Clara</option>
            </select>
          </div>

          {/* Forma de Pagamento */}
          <div className="space-y-2">
            <div className="grid grid-cols-3 gap-1.5">
              {(['PIX', 'Cartão na Entrega', 'Dinheiro'] as PaymentMethod[]).map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setPaymentMethod(method)}
                  className={`rounded-xl border px-2 py-2 text-[11px] font-bold transition ${
                    paymentMethod === method
                      ? 'border-[#FACC15] bg-[#FACC15]/20 text-[#FACC15]'
                      : 'border-white/10 bg-[#050505] text-[#FEF08A]/75 hover:text-[#FFFBEB]'
                  }`}
                >
                  {method}
                </button>
              ))}
            </div>

            {paymentMethod === 'PIX' && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#FACC15]/25 bg-[#050505] px-3 py-2 text-[11px]">
                <div>
                  <span className="block text-[#FEF08A]/70">Chave PIX CNPJ:</span>
                  <span className="font-mono font-bold text-[#FFFBEB]">{pixKey}</span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyPix}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#FACC15] px-2.5 py-1 font-bold text-[#050505]"
                >
                  {pixCopied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {pixCopied ? 'Copiado' : 'Copiar'}
                </button>
              </div>
            )}

            {paymentMethod === 'Dinheiro' && (
              <input
                type="text"
                value={changeFor}
                onChange={(e) => setChangeFor(e.target.value)}
                placeholder="Troco para quanto? (Ex: R$ 100,00)"
                className="w-full rounded-xl border border-white/15 bg-[#050505] px-3.5 py-2 text-xs text-[#FFFBEB] outline-none focus:border-[#FACC15]"
              />
            )}
          </div>

          <div className="space-y-1 rounded-xl bg-[#050505] p-3 text-xs">
            <div className="flex justify-between text-[#FEF08A]/75">
              <span>Subtotal</span>
              <span>R$ {subtotal.toFixed(2).replace('.', ',')}</span>
            </div>
            <div className="flex justify-between text-[#FEF08A]/75">
              <span>Taxa de entrega</span>
              <span>R$ {deliveryFee.toFixed(2).replace('.', ',')}</span>
            </div>
            <div className="flex justify-between border-t border-white/10 pt-1.5 text-sm font-extrabold text-[#FFFBEB]">
              <span>Total</span>
              <span className="text-[#FACC15]">R$ {total.toFixed(2).replace('.', ',')}</span>
            </div>
          </div>

          {placedMessage && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-500/20 p-2.5 text-xs font-bold text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{placedMessage}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={cart.length === 0}
            className="btn-primary-orange w-full rounded-xl bg-gradient-to-r from-[#FACC15] to-[#CA8A04] py-3 text-xs font-black uppercase tracking-wider text-[#050505] shadow-lg shadow-[#FACC15]/25 transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Confirmar Pedido com Delivery
          </button>
        </form>
      </div>
    </div>
  );
};
