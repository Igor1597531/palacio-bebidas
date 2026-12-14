import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  KeyRound,
  PlusCircle,
  PackagePlus,
  Truck,
  CheckCircle2,
  Copy,
  Check,
  TrendingUp,
  Snowflake,
  Beer,
  Utensils,
  Package,
  Plus,
  Minus,
  Eye,
  EyeOff,
  Sliders,
} from 'lucide-react';
import {
  CategoryKey,
  DeliveryOrder,
  InviteCodeRecord,
  OrderStatus,
  ProductItem,
  UserVisibilitySettings,
} from '../types';
import { PALACIO_LOGO_URL, BRAND_INFO } from '../data/mockData';

interface AdminPanelProps {
  products: ProductItem[];
  inviteCodes: InviteCodeRecord[];
  orders: DeliveryOrder[];
  visibility: UserVisibilitySettings;
  onToggleVisibility: (key: keyof UserVisibilitySettings) => void;
  onGenerateInviteCode: (clientName: string, phone: string) => InviteCodeRecord;
  onAddProduct: (product: Omit<ProductItem, 'id'>) => void;
  onAdjustStock: (productId: string, delta: number) => void;
  onUpdateOrderStatus: (orderId: string, nextStatus: OrderStatus) => void;
  pixKey: string;
  deliveryFee: number;
  onSaveStoreSettings: (pixKey: string, deliveryFee: number) => void;
  onVoltar: () => void;
}

const VISIBILITY_ITEMS: {
  key: keyof UserVisibilitySettings;
  label: string;
  description: string;
}[] = [
  {
    key: 'showLiveDeliveryCard',
    label: 'Card de Rastreio ao Vivo no Topo',
    description: 'Mostra ou oculta o painel de entregas ao vivo para usuários',
  },
  {
    key: 'showCategoryTabs',
    label: 'Abas de Categorias',
    description: 'Mostra ou oculta filtros por categoria na vitrine do usuário',
  },
  {
    key: 'showColdFilter',
    label: 'Botão "Só Geladas"',
    description: 'Mostra ou oculta o filtro rápido de bebidas geladas',
  },
  {
    key: 'showSearchBar',
    label: 'Barra de Busca de Produtos',
    description: 'Mostra ou oculta o campo de pesquisa para usuários',
  },
  {
    key: 'showCartDrawer',
    label: 'Sacola & Checkout Delivery',
    description: 'Mostra ou oculta a sacola de compras para usuários',
  },
  {
    key: 'showOrderHistory',
    label: 'Acompanhamento de Pedidos',
    description: 'Mostra ou oculta o status dos pedidos para usuários',
  },
];

export const AdminPanel: React.FC<AdminPanelProps> = ({
  products,
  inviteCodes,
  orders,
  visibility,
  onToggleVisibility,
  onGenerateInviteCode,
  onAddProduct,
  onAdjustStock,
  onUpdateOrderStatus,
  pixKey,
  deliveryFee,
  onSaveStoreSettings,
  onVoltar,
}) => {
  const [targetClientName, setTargetClientName] = useState('');
  const [targetPhone, setTargetPhone] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);

  const [pixInput, setPixInput] = useState(pixKey);
  const [feeInput, setFeeInput] = useState(String(deliveryFee).replace('.', ','));
  const [settingsSaved, setSettingsSaved] = useState(false);

  useEffect(() => {
    setPixInput(pixKey);
  }, [pixKey]);
  useEffect(() => {
    setFeeInput(String(deliveryFee).replace('.', ','));
  }, [deliveryFee]);

  const handleSaveStoreSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const fee = Number(feeInput.replace(',', '.'));
    onSaveStoreSettings(pixInput.trim(), Number.isFinite(fee) && fee >= 0 ? fee : 0);
    setSettingsSaved(true);
    setTimeout(() => setSettingsSaved(false), 2000);
  };

  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] =
    useState<Exclude<CategoryKey, 'todos'>>('bebidas');
  const [prodPrice, setProdPrice] = useState('45.00');
  const [prodStock, setProdStock] = useState('25');
  const [prodUnit, setProdUnit] = useState('Pack / Unidade');

  const totalRevenue = orders.reduce((acc, o) => acc + o.total, 0);
  const totalUnitsInStock = products.reduce((acc, p) => acc + p.stock, 0);
  const activeCodesCount = inviteCodes.filter((c) => c.status === 'Ativado').length;

  const handleCreateCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetClientName.trim()) return;
    onGenerateInviteCode(targetClientName.trim(), targetPhone.trim() || '(37) 99000-0000');
    setTargetClientName('');
    setTargetPhone('');
  };

  // Copiar de verdade: tenta a área de transferência e, se o navegador
  // não deixar (HTTP, aplicativo instalado), usa o método antigo.
  // Só mostra "Copiado" quando realmente copiou.
  const copiarTexto = async (texto: string): Promise<boolean> => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(texto);
        return true;
      }
      throw new Error('sem clipboard');
    } catch {
      try {
        const area = document.createElement('textarea');
        area.value = texto;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.focus();
        area.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(area);
        return ok;
      } catch {
        return false;
      }
    }
  };

  const handleCopyInvite = async (rec: InviteCodeRecord) => {
    const msg = `Olá ${rec.clientName}! Seu código VIP de acesso ao ${BRAND_INFO.name} é: *${rec.code}*. Use para liberar seu cadastro e pedir bebidas geladas, congelados e comes e bebes!`;
    const ok = await copiarTexto(msg);
    if (ok) {
      setCopiedCode(rec.code);
      setCopyError(null);
      setTimeout(() => setCopiedCode(null), 1800);
    } else {
      setCopyError(msg);
    }
  };

  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName.trim()) return;
    onAddProduct({
      name: prodName.trim(),
      category: prodCategory,
      price: Math.max(1, Number(prodPrice) || 19.9),
      stock: Math.max(1, Number(prodStock) || 10),
      unitLabel: prodUnit.trim() || 'Unidade',
      badge: prodCategory === 'congelados' ? '-18°C Congelado' : 'Novo no Estoque',
      temperatureNote:
        prodCategory === 'congelados'
          ? 'Ultrafreezer -20°C'
          : prodCategory === 'bebidas'
          ? 'Geladeira 2°C'
          : 'Pronto p/ envio',
      isCold: prodCategory === 'bebidas',
    });
    setProdName('');
  };

  return (
    <div className="space-y-8">
      {/* Voltar para a Vitrine */}
      <button
        type="button"
        onClick={onVoltar}
        className="inline-flex items-center gap-2 rounded-xl border border-[#FACC15]/40 bg-[#0D0D10] px-4 py-2.5 text-sm font-bold text-[#FACC15] transition hover:border-[#FACC15] hover:bg-[#FACC15] hover:text-[#050505]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Voltar para a Vitrine</span>
      </button>

      {/* Banner de Gestão da Marca */}
      <div className="card-surface flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#FACC15]/30 bg-[#0D0D10] p-5">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#FACC15]/35 bg-[#050505] p-1">
            <img
              src={PALACIO_LOGO_URL}
              alt="Palácio Bebidas"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#FACC15]">
              Central do Administrador Único • {BRAND_INFO.subtitle}
            </span>
            <h2 className="font-display-condensed text-2xl font-extrabold uppercase tracking-wide text-[#FFFBEB]">
              Gestão Palácio Bebidas
            </h2>
          </div>
        </div>
        <span className="rounded-xl border border-[#FACC15]/30 bg-[#FACC15]/10 px-3 py-1.5 text-xs font-bold text-[#FEF08A]">
          {BRAND_INFO.author}
        </span>
      </div>

      {/* KPIs Executivos */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card-surface rounded-2xl border border-[#FACC15]/20 bg-[#0D0D10] p-5">
          <div className="flex items-center justify-between text-xs font-bold text-[#FEF08A]/75">
            <span>FATURAMENTO DELIVERY</span>
            <TrendingUp className="h-4 w-4 text-[#FACC15]" />
          </div>
          <p className="mt-2 font-display-condensed text-3xl font-extrabold text-[#FFFBEB]">
            R$ {totalRevenue.toFixed(2).replace('.', ',')}
          </p>
          <p className="mt-1 text-[11px] text-[#FACC15]">Pedidos monitorados em tempo real</p>
        </div>

        <div className="card-surface rounded-2xl border border-[#FACC15]/20 bg-[#0D0D10] p-5">
          <div className="flex items-center justify-between text-xs font-bold text-[#FEF08A]/75">
            <span>CÓDIGOS DE CLIENTES</span>
            <KeyRound className="h-4 w-4 text-[#FACC15]" />
          </div>
          <p className="mt-2 font-display-condensed text-3xl font-extrabold text-[#FFFBEB]">
            {inviteCodes.length}{' '}
            <span className="text-base font-semibold text-[#FEF08A]/70">
              ({activeCodesCount} ativos)
            </span>
          </p>
          <p className="mt-1 text-[11px] text-[#FEF08A]/70">Gerados exclusivamente pelo admin</p>
        </div>

        <div className="card-surface rounded-2xl border border-[#FACC15]/20 bg-[#0D0D10] p-5">
          <div className="flex items-center justify-between text-xs font-bold text-[#FEF08A]/75">
            <span>ITENS EM ESTOQUE</span>
            <Snowflake className="h-4 w-4 text-[#FACC15]" />
          </div>
          <p className="mt-2 font-display-condensed text-3xl font-extrabold text-[#FFFBEB]">
            {totalUnitsInStock} un
          </p>
          <p className="mt-1 text-[11px] text-[#FEF08A]/70">Bebidas, congelados e comes e bebes</p>
        </div>

        <div className="card-surface rounded-2xl border border-[#FACC15]/20 bg-[#0D0D10] p-5">
          <div className="flex items-center justify-between text-xs font-bold text-[#FEF08A]/75">
            <span>ENTREGAS ATIVAS</span>
            <Truck className="h-4 w-4 text-[#CA8A04]" />
          </div>
          <p className="mt-2 font-display-condensed text-3xl font-extrabold text-[#FFFBEB]">
            {orders.length}
          </p>
          <p className="mt-1 text-[11px] text-[#FEF08A]">Rastreamento de tempo estimado ativo</p>
        </div>
      </div>

      {/* Chave PIX + Taxa de entrega */}
      <section className="card-surface rounded-2xl border border-[#FACC15]/30 bg-[#0D0D10] p-6">
        <div className="flex items-center gap-2.5 border-b border-[#FACC15]/15 pb-4">
          <KeyRound className="h-5 w-5 text-[#FACC15]" />
          <div>
            <h2 className="font-display-condensed text-xl font-extrabold uppercase tracking-wide text-[#FFFBEB]">
              Chave PIX e Taxa de Entrega
            </h2>
            <p className="text-xs text-[#FEF08A]/75">
              Vale para todos os clientes na hora de fechar o pedido. Troque a chave
              PIX de exemplo pela chave de verdade da loja.
            </p>
          </div>
        </div>
        <form
          onSubmit={handleSaveStoreSettings}
          className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-[1fr_180px_auto] md:items-end"
        >
          <div>
            <label className="mb-1 block text-xs font-bold text-[#FEF08A]">
              Chave PIX da loja
            </label>
            <input
              type="text"
              value={pixInput}
              onChange={(e) => setPixInput(e.target.value)}
              placeholder="Ex: CNPJ, e-mail ou telefone da loja"
              className="w-full rounded-xl border border-white/15 bg-[#050505] px-3.5 py-2.5 text-xs text-[#FFFBEB] outline-none focus:border-[#FACC15]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#FEF08A]">
              Taxa de entrega (R$)
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={feeInput}
              onChange={(e) => setFeeInput(e.target.value)}
              placeholder="7,90"
              className="w-full rounded-xl border border-white/15 bg-[#050505] px-3.5 py-2.5 text-xs text-[#FFFBEB] outline-none focus:border-[#FACC15]"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FACC15] to-[#CA8A04] px-4 py-2.5 text-xs font-black text-[#050505] transition hover:brightness-105"
          >
            {settingsSaved ? <Check className="h-4 w-4" /> : <KeyRound className="h-4 w-4" />}
            <span>{settingsSaved ? 'Salvo!' : 'Salvar'}</span>
          </button>
        </form>
      </section>

      {/* BOTÕES PARA OCULTAR OU MOSTRAR ITENS PARA OS USUÁRIOS */}
      <section className="card-surface rounded-2xl border border-[#FACC15]/30 bg-[#0D0D10] p-6">
        <div className="flex items-center justify-between gap-2 border-b border-[#FACC15]/15 pb-4">
          <div className="flex items-center gap-2.5">
            <Sliders className="h-5 w-5 text-[#FACC15]" />
            <div>
              <h2 className="font-display-condensed text-xl font-extrabold uppercase tracking-wide text-[#FFFBEB]">
                Visibilidade de Itens para os Usuários
              </h2>
              <p className="text-xs text-[#FEF08A]/75">
                Escolha o que fica visível ou oculto na tela dos usuários comuns
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {VISIBILITY_ITEMS.map((item) => {
            const isVisible = visibility[item.key];
            return (
              <div
                key={item.key}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#050505] p-3.5"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#FFFBEB]">{item.label}</p>
                  <p className="mt-0.5 text-[11px] text-[#FEF08A]/70">{item.description}</p>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleVisibility(item.key)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-extrabold transition ${
                    isVisible
                      ? 'bg-[#FACC15] text-[#050505]'
                      : 'border border-white/15 bg-[#0D0D10] text-[#FEF08A]/70 hover:text-[#FFFBEB]'
                  }`}
                >
                  {isVisible ? (
                    <>
                      <Eye className="h-3.5 w-3.5" />
                      <span>Visível</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3.5 w-3.5" />
                      <span>Oculto</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Gerador de Códigos + Cadastro de Produto */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Gerador de Código do Administrador */}
        <section className="card-surface rounded-2xl border border-[#FACC15]/25 bg-[#0D0D10] p-6">
          <div className="flex items-center gap-2.5 border-b border-[#FACC15]/15 pb-4">
            <KeyRound className="h-5 w-5 shrink-0 text-[#FACC15]" />
            <div>
              <h2 className="font-display-condensed text-xl font-extrabold uppercase tracking-wide text-[#FFFBEB]">
                Gerador de Código para Usuário
              </h2>
              <p className="text-xs text-[#FEF08A]/75">
                Emita códigos exclusivos para liberar cadastros e acessos de usuários
              </p>
            </div>
          </div>

          <form onSubmit={handleCreateCode} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={targetClientName}
              onChange={(e) => setTargetClientName(e.target.value)}
              required
              placeholder="Nome do usuário"
              className="rounded-xl border border-white/15 bg-[#050505] px-3.5 py-2.5 text-xs text-[#FFFBEB] outline-none focus:border-[#FACC15] sm:col-span-2"
            />
            <input
              type="text"
              value={targetPhone}
              onChange={(e) => setTargetPhone(e.target.value)}
              placeholder="(37) 99999-9999"
              className="rounded-xl border border-white/15 bg-[#050505] px-3.5 py-2.5 text-xs text-[#FFFBEB] outline-none focus:border-[#FACC15]"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FACC15] px-4 py-2.5 text-xs font-black text-[#050505] transition hover:bg-[#FEF08A] sm:col-span-3"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Gerar Novo Código</span>
            </button>
          </form>

          <div className="mt-5 max-h-60 space-y-2.5 overflow-y-auto pr-1">
            {inviteCodes.map((rec) => (
              <div
                key={rec.code}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#050505] px-4 py-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-extrabold text-[#FACC15]">
                      {rec.code}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        rec.status === 'Ativado'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-[#CA8A04]/25 text-[#FEF08A]'
                      }`}
                    >
                      {rec.status}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[#FEF08A]/85">
                    Destinado a: <strong className="text-[#FFFBEB]">{rec.clientName}</strong> • {rec.phone}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopyInvite(rec)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#FACC15]/25 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-[#FFFBEB] hover:bg-white/15"
                >
                  {copiedCode === rec.code ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Convite Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#FACC15]" />
                      <span>Copiar Convite</span>
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>

          {/* Se o navegador não deixou copiar sozinho, mostra o texto para copiar na mão */}
          {copyError && (
            <div className="mt-4 rounded-xl border border-red-400/40 bg-red-500/10 p-4">
              <p className="text-xs font-bold text-red-300">
                Não consegui copiar sozinho — segure o texto abaixo e copie na mão:
              </p>
              <textarea
                readOnly
                value={copyError}
                rows={3}
                onFocus={(e) => e.target.select()}
                className="mt-2 w-full rounded-lg border border-white/20 bg-[#050505] p-2.5 text-xs text-[#FFFBEB]"
              />
            </div>
          )}
        </section>

        {/* Cadastro de Novo Produto */}
        <section className="card-surface rounded-2xl border border-[#FACC15]/25 bg-[#0D0D10] p-6">
          <div className="flex items-center gap-2.5 border-b border-[#FACC15]/15 pb-4">
            <PackagePlus className="h-5 w-5 shrink-0 text-[#FACC15]" />
            <div>
              <h2 className="font-display-condensed text-xl font-extrabold uppercase tracking-wide text-[#FFFBEB]">
                Cadastrar Produto (Bebidas, Congelados, Comes e Bebes)
              </h2>
              <p className="text-xs text-[#FEF08A]/75">
                Adicione itens direto à vitrine e ao controle de estoque da adega
              </p>
            </div>
          </div>

          <form onSubmit={handleCreateProduct} className="mt-4 space-y-3">
            <input
              type="text"
              value={prodName}
              onChange={(e) => setProdName(e.target.value)}
              required
              placeholder="Ex: Combo Espetinhos Congelados + Refrigerante 2L"
              className="w-full rounded-xl border border-white/15 bg-[#050505] px-3.5 py-2.5 text-xs text-[#FFFBEB] outline-none focus:border-[#FACC15]"
            />

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <select
                value={prodCategory}
                onChange={(e) =>
                  setProdCategory(e.target.value as Exclude<CategoryKey, 'todos'>)
                }
                className="rounded-xl border border-white/15 bg-[#050505] px-3 py-2.5 text-xs text-[#FFFBEB] outline-none focus:border-[#FACC15] sm:col-span-2"
              >
                <option value="bebidas">Bebidas Geladas</option>
                <option value="congelados">Congelados -18°C</option>
                <option value="comes_e_bebes">Comes e Bebes</option>
                <option value="mercearia">Mercearia &amp; Conveniência</option>
              </select>

              <input
                type="number"
                step="0.1"
                value={prodPrice}
                onChange={(e) => setProdPrice(e.target.value)}
                placeholder="Preço R$"
                className="rounded-xl border border-white/15 bg-[#050505] px-3 py-2.5 text-xs text-[#FFFBEB] outline-none focus:border-[#FACC15]"
              />

              <input
                type="number"
                value={prodStock}
                onChange={(e) => setProdStock(e.target.value)}
                placeholder="Estoque"
                className="rounded-xl border border-white/15 bg-[#050505] px-3 py-2.5 text-xs text-[#FFFBEB] outline-none focus:border-[#FACC15]"
              />
            </div>

            <input
              type="text"
              value={prodUnit}
              onChange={(e) => setProdUnit(e.target.value)}
              placeholder="Embalagem / unidade (Ex: Caixa 12un, Bandeja 1kg)"
              className="w-full rounded-xl border border-white/15 bg-[#050505] px-3.5 py-2.5 text-xs text-[#FFFBEB] outline-none focus:border-[#FACC15]"
            />

            <button
              type="submit"
              className="btn-primary-orange inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FACC15] to-[#CA8A04] px-4 py-2.5 text-xs font-extrabold text-[#050505] transition hover:brightness-105"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Publicar Produto na Vitrine</span>
            </button>
          </form>
        </section>
      </div>

      {/* Controle Rápido de Estoque */}
      <section className="card-surface rounded-2xl border border-white/10 bg-[#0D0D10] p-6">
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2">
            <Package className="h-5 w-5 text-[#FACC15]" />
            <h2 className="font-display-condensed text-xl font-extrabold uppercase tracking-wide text-[#FFFBEB]">
              Controle de Estoque em Tempo Real
            </h2>
          </div>
          <span className="text-xs text-[#FEF08A]/70">{products.length} produtos cadastrados</span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {products.map((prod) => (
            <div
              key={prod.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#050505] p-3.5 text-xs"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-[#FFFBEB]">{prod.name}</p>
                <p className="mt-0.5 text-[11px] text-[#FEF08A]/70">
                  {prod.unitLabel} • R$ {prod.price.toFixed(2).replace('.', ',')}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onAdjustStock(prod.id, -1)}
                  className="rounded-lg border border-white/15 p-1.5 text-[#FFFBEB] hover:bg-white/10"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span
                  className={`min-w-[44px] text-center font-mono text-xs font-bold ${
                    prod.stock < 5 ? 'text-rose-400' : 'text-[#FACC15]'
                  }`}
                >
                  {prod.stock} un
                </span>
                <button
                  type="button"
                  onClick={() => onAdjustStock(prod.id, 1)}
                  className="rounded-lg border border-white/15 p-1.5 text-[#FFFBEB] hover:bg-white/10"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Gestão de Pedidos & Delivery */}
      <section className="card-surface rounded-2xl border border-white/10 bg-[#0D0D10] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2">
            <Truck className="h-5 w-5 text-[#FACC15]" />
            <h2 className="font-display-condensed text-xl font-extrabold uppercase tracking-wide text-[#FFFBEB]">
              Controle de Entregas &amp; Pedidos Delivery
            </h2>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-[#FEF08A]/75">
            <span className="inline-flex items-center gap-1">
              <Beer className="h-3.5 w-3.5 text-[#FACC15]" /> Bebidas
            </span>
            <span className="inline-flex items-center gap-1">
              <Snowflake className="h-3.5 w-3.5 text-[#FACC15]" /> Congelados
            </span>
            <span className="inline-flex items-center gap-1">
              <Utensils className="h-3.5 w-3.5 text-[#CA8A04]" /> Comes e Bebes
            </span>
          </div>
        </div>

        <div className="mt-4 divide-y divide-white/10">
          {orders.map((ord) => (
            <div
              key={ord.id}
              className="flex flex-col justify-between gap-4 py-4 md:flex-row md:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#FACC15]">
                    {ord.id}
                  </span>
                  <span className="text-sm font-bold text-[#FFFBEB]">{ord.customerName}</span>
                  <span className="rounded bg-[#FACC15]/15 px-2 py-0.5 font-mono text-[10px] text-[#FEF08A]">
                    Código: {ord.inviteCode}
                  </span>
                  <span className="text-xs text-[#FEF08A]/70">
                    • {ord.neighborhood} ({ord.createdAt})
                  </span>
                </div>
                <p className="text-xs text-[#FFFBEB]/90">{ord.itemsSummary}</p>
                <p className="text-[11px] text-[#FEF08A]/70">
                  Endereço: {ord.address} • Pagamento:{' '}
                  <strong className="text-[#FFFBEB]">{ord.paymentMethod || 'PIX'}</strong>
                  {ord.changeFor ? ` (Troco p/ ${ord.changeFor})` : ''} • Previsão:{' '}
                  <strong className="text-[#FFFBEB]">{ord.etaMinutes} min</strong> • Total:{' '}
                  <strong className="text-[#FACC15]">
                    R$ {ord.total.toFixed(2).replace('.', ',')}
                  </strong>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(['Preparando no Estoque', 'Em Rota de Entrega', 'Entregue'] as OrderStatus[]).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onUpdateOrderStatus(ord.id, st)}
                      className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition ${
                        ord.status === st
                          ? 'bg-[#FACC15] text-[#050505]'
                          : 'border border-white/10 bg-[#050505] text-[#FEF08A]/80 hover:bg-white/10'
                      }`}
                    >
                      {st === 'Entregue' && ord.status === st ? (
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" /> {st}
                        </span>
                      ) : (
                        st
                      )}
                    </button>
                  )
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
