import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Beer,
  Snowflake,
  Utensils,
  ShoppingBag,
  Plus,
  Search,
  Truck,
  Sparkles,
  Crown,
} from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { BrandHeader } from './components/BrandHeader';
import { AdminPanel } from './components/AdminPanel';
import { CartDrawer } from './components/CartDrawer';
import {
  INITIAL_ACCOUNTS,
  INITIAL_INVITE_CODES,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_SETTINGS,
  LAST_ACCOUNT_KEY,
  PALACIO_LOGO_URL,
  BRAND_INFO,
} from './data/mockData';
import {
  AppSettings,
  CartEntry,
  CategoryKey,
  DeliveryOrder,
  InviteCodeRecord,
  OrderStatus,
  PaymentMethod,
  ProductItem,
  RegisteredAccount,
  UserRole,
  UserVisibilitySettings,
} from './types';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  RemoteState,
  activateInviteCode,
  fetchAll,
  insertProfile,
  upsertInvite,
  upsertOrder,
  upsertProduct,
  upsertProducts,
  upsertSettings,
} from './lib/db';

const CATEGORY_TABS: { key: CategoryKey; label: string; icon: React.ReactNode }[] = [
  { key: 'todos', label: 'Tudo na Vitrine', icon: <Crown className="h-4 w-4" /> },
  { key: 'bebidas', label: 'Bebidas Geladas', icon: <Beer className="h-4 w-4" /> },
  { key: 'congelados', label: 'Congelados -18°C', icon: <Snowflake className="h-4 w-4" /> },
  { key: 'comes_e_bebes', label: 'Comes e Bebes', icon: <Utensils className="h-4 w-4" /> },
  { key: 'mercearia', label: 'Mercearia & Kits', icon: <ShoppingBag className="h-4 w-4" /> },
];

// Cache local: usado no Modo local (sem chaves ou Supabase fora do ar)
// e como ponto de partida enquanto o Supabase responde.
const LOCAL_KEY = 'palacio_v2_state_v1';

interface LocalState {
  accounts: RegisteredAccount[];
  inviteCodes: InviteCodeRecord[];
  products: ProductItem[];
  orders: DeliveryOrder[];
  settings: AppSettings;
}

const seedState = (): LocalState => ({
  accounts: INITIAL_ACCOUNTS,
  inviteCodes: INITIAL_INVITE_CODES,
  products: INITIAL_PRODUCTS,
  orders: INITIAL_ORDERS,
  settings: INITIAL_SETTINGS,
});

function loadLocalState(): LocalState {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return seedState();
    const parsed = JSON.parse(raw) as Partial<LocalState>;
    if (
      !Array.isArray(parsed.accounts) ||
      !Array.isArray(parsed.inviteCodes) ||
      !Array.isArray(parsed.products) ||
      !Array.isArray(parsed.orders) ||
      !parsed.settings
    ) {
      return seedState();
    }
    return {
      accounts: parsed.accounts,
      inviteCodes: parsed.inviteCodes,
      products: parsed.products,
      orders: parsed.orders,
      settings: {
        ...INITIAL_SETTINGS,
        ...parsed.settings,
        visibility: { ...INITIAL_SETTINGS.visibility, ...parsed.settings.visibility },
      },
    };
  } catch {
    return seedState();
  }
}

export default function App() {
  const [initial] = useState<LocalState>(loadLocalState);
  const [accounts, setAccounts] = useState<RegisteredAccount[]>(initial.accounts);
  const [currentUser, setCurrentUser] = useState<RegisteredAccount | null>(null);
  const [activeMode, setActiveMode] = useState<'cliente' | 'admin'>('cliente');

  const [settings, setSettings] = useState<AppSettings>(initial.settings);
  const visibility = settings.visibility;

  const [selectedCategory, setSelectedCategory] = useState<CategoryKey>('todos');
  const [onlyCold, setOnlyCold] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const [products, setProducts] = useState<ProductItem[]>(initial.products);
  const [inviteCodes, setInviteCodes] = useState<InviteCodeRecord[]>(initial.inviteCodes);
  const [orders, setOrders] = useState<DeliveryOrder[]>(initial.orders);
  const [cart, setCart] = useState<CartEntry[]>([]);

  const [isCartOpen, setIsCartOpen] = useState(false);
  // true = Online (Supabase), false = Modo local, null = conectando
  const [online, setOnline] = useState<boolean | null>(
    isSupabaseConfigured ? null : false
  );

  const lastMutationRef = useRef(0);
  const fetchingRef = useRef(false);

  const hasAdmin = accounts.some((a) => a.role === 'admin');

  /* ----- cache local ----- */
  useEffect(() => {
    try {
      const state: LocalState = { accounts, inviteCodes, products, orders, settings };
      localStorage.setItem(LOCAL_KEY, JSON.stringify(state));
    } catch {
      // aparelho sem espaço: o app continua funcionando em memória
    }
  }, [accounts, inviteCodes, products, orders, settings]);

  /* ----- sincronização com o Supabase ----- */
  const applyRemote = useCallback((remote: RemoteState) => {
    setAccounts(remote.accounts);
    setInviteCodes(remote.inviteCodes);
    setProducts(remote.products);
    setOrders(remote.orders);
    setSettings(remote.settings);
    setCurrentUser((prev) =>
      prev ? remote.accounts.find((a) => a.id === prev.id) ?? prev : prev
    );
  }, []);

  const refresh = useCallback(async (): Promise<RemoteState | null> => {
    if (!supabase || fetchingRef.current) return null;
    fetchingRef.current = true;
    try {
      const remote = await fetchAll();
      applyRemote(remote);
      setOnline(true);
      return remote;
    } catch {
      setOnline(false);
      return null;
    } finally {
      fetchingRef.current = false;
    }
  }, [applyRemote]);

  useEffect(() => {
    const sb = supabase;
    if (!sb) return;
    void refresh();

    // Refetch periódico + ao voltar para a aba (pula logo após uma gravação própria)
    const tick = () => {
      if (Date.now() - lastMutationRef.current > 2500) void refresh();
    };
    const interval = window.setInterval(tick, 20000);
    window.addEventListener('focus', tick);

    // Realtime: qualquer mudança nas tabelas recarrega os dados
    let debounce: number | undefined;
    const channel = sb.channel('palacio-bebidas-sync');
    for (const table of ['profiles', 'invite_codes', 'products', 'orders', 'app_settings']) {
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table },
        () => {
          window.clearTimeout(debounce);
          debounce = window.setTimeout(() => void refresh(), 400);
        }
      );
    }
    channel.subscribe();

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', tick);
      window.clearTimeout(debounce);
      void sb.removeChannel(channel);
    };
  }, [refresh]);

  /** Grava no Supabase quando online; se falhar, cai para Modo local (cache local já salvou). */
  const persist = useCallback((fn: () => Promise<void>) => {
    if (!supabase) return;
    lastMutationRef.current = Date.now();
    fn()
      .then(() => setOnline(true))
      .catch(() => setOnline(false));
  }, []);

  const handleLoginSuccess = (account: RegisteredAccount) => {
    // Lembra a conta NESTE aparelho: é isso que libera biometria/facial depois.
    try {
      localStorage.setItem(LAST_ACCOUNT_KEY, account.id);
    } catch {
      /* ignora */
    }
    setCurrentUser(account);
    setActiveMode(account.role === 'admin' ? 'admin' : 'cliente');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setActiveMode('cliente');
    setIsCartOpen(false);
  };

  const handleRegisterAccount = async (payload: {
    name: string;
    identifier: string;
    password: string;
    role: UserRole;
    inviteCode?: string;
    biometricEnabled: boolean;
    faceIdEnabled: boolean;
  }): Promise<{ ok: boolean; message: string; account?: RegisteredAccount }> => {
    // Online: confere as regras com os dados fresquinhos do banco
    let knownAccounts = accounts;
    let knownInvites = inviteCodes;
    let remoteOk = false;
    if (supabase) {
      const remote = await refresh();
      if (remote) {
        remoteOk = true;
        knownAccounts = remote.accounts;
        knownInvites = remote.inviteCodes;
      }
    }

    if (payload.role === 'admin' && knownAccounts.some((a) => a.role === 'admin')) {
      return {
        ok: false,
        message: 'Já existe 1 Administrador cadastrado. Apenas 1 Administrador é permitido.',
      };
    }

    const exists = knownAccounts.some(
      (a) => a.identifier.toLowerCase() === payload.identifier.toLowerCase()
    );
    if (exists) {
      return { ok: false, message: 'Este e-mail ou telefone já está cadastrado.' };
    }

    let matchedCode: InviteCodeRecord | undefined;
    if (payload.role === 'usuario') {
      const code = (payload.inviteCode ?? '').trim().toUpperCase();
      if (!code) {
        return {
          ok: false,
          message: 'Informe o código de convite que o administrador gerou para você.',
        };
      }
      matchedCode = knownInvites.find((c) => c.code === code);
      if (!matchedCode) {
        return {
          ok: false,
          message: 'Código de convite não encontrado. Confira o código com o administrador.',
        };
      }
      if (matchedCode.status === 'Ativado') {
        return {
          ok: false,
          message: 'Este código de convite já foi ativado por outro usuário.',
        };
      }
    }

    const newAcc: RegisteredAccount = {
      id: `${payload.role === 'admin' ? 'ADM' : 'USR'}-${Date.now().toString(36)}${Math.floor(
        Math.random() * 900 + 100
      )}`,
      name: payload.name,
      identifier: payload.identifier,
      password: payload.password,
      role: payload.role,
      inviteCode: matchedCode?.code,
      biometricEnabled: payload.biometricEnabled,
      faceIdEnabled: payload.faceIdEnabled,
      createdAt: 'Agora mesmo',
    };

    if (supabase && remoteOk) {
      try {
        await insertProfile(newAcc);
        if (matchedCode) {
          const activated = await activateInviteCode(matchedCode.code, payload.name);
          if (!activated) {
            return {
              ok: false,
              message: 'Este código de convite acabou de ser ativado por outro usuário.',
            };
          }
        }
        setOnline(true);
        lastMutationRef.current = Date.now();
      } catch {
        setOnline(false);
        return {
          ok: false,
          message: 'Não consegui salvar o cadastro agora. Confira a conexão e tente de novo.',
        };
      }
    }

    setAccounts((prev) => [...prev, newAcc]);
    if (matchedCode) {
      const code = matchedCode.code;
      setInviteCodes((prev) =>
        prev.map((c) =>
          c.code === code ? { ...c, status: 'Ativado', usedBy: payload.name } : c
        )
      );
    }
    return {
      ok: true,
      message: `Cadastro de ${payload.role === 'admin' ? 'Administrador' : 'Usuário'} concluído!`,
      account: newAcc,
    };
  };

  const handleToggleVisibility = (key: keyof UserVisibilitySettings) => {
    const next: AppSettings = {
      ...settings,
      visibility: { ...settings.visibility, [key]: !settings.visibility[key] },
    };
    setSettings(next);
    persist(() => upsertSettings(next));
  };

  const handleSaveStoreSettings = (pixKey: string, deliveryFee: number) => {
    const next: AppSettings = { ...settings, pixKey, deliveryFee };
    setSettings(next);
    persist(() => upsertSettings(next));
  };

  const handleGenerateInviteCode = (
    clientName: string,
    phone: string
  ): InviteCodeRecord => {
    let code = '';
    do {
      code = `PAL-${Math.floor(1000 + Math.random() * 9000)}`;
    } while (inviteCodes.some((c) => c.code === code));
    const record: InviteCodeRecord = {
      code,
      clientName,
      phone,
      createdAt: 'Agora mesmo',
      status: 'Disponível',
    };
    setInviteCodes((prev) => [record, ...prev]);
    persist(() => upsertInvite(record));
    return record;
  };

  const handleAddToCart = (product: ProductItem) => {
    if (product.stock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const handleUpdateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((entry) => {
          if (entry.product.id !== productId) return entry;
          const nextQty = entry.quantity + delta;
          if (nextQty > entry.product.stock) return entry;
          return { ...entry, quantity: nextQty };
        })
        .filter((entry) => entry.quantity > 0)
    );
  };

  const handleRemoveItem = (productId: string) => {
    setCart((prev) => prev.filter((entry) => entry.product.id !== productId));
  };

  const handleAddProduct = (newProd: Omit<ProductItem, 'id'>) => {
    const minSort = products.reduce(
      (min, p) => Math.min(min, p.sortOrder ?? 0),
      0
    );
    const created: ProductItem = {
      ...newProd,
      id: `PRD-${Date.now().toString(36)}${Math.floor(Math.random() * 900 + 100)}`,
      sortOrder: minSort - 1,
    };
    setProducts((prev) => [created, ...prev]);
    persist(() => upsertProduct(created));
  };

  const handleAdjustStock = (productId: string, delta: number) => {
    const target = products.find((p) => p.id === productId);
    if (!target) return;
    const updated: ProductItem = {
      ...target,
      stock: Math.max(0, target.stock + delta),
    };
    setProducts((prev) => prev.map((p) => (p.id === productId ? updated : p)));
    persist(() => upsertProduct(updated));
  };

  const handleCheckoutOrder = (payload: {
    customerName: string;
    address: string;
    neighborhood: string;
    paymentMethod: PaymentMethod;
    changeFor?: string;
  }) => {
    const subtotal = cart.reduce(
      (sum, entry) => sum + entry.product.price * entry.quantity,
      0
    );
    const total = subtotal + settings.deliveryFee;
    const summary = cart
      .map((entry) => `${entry.quantity}x ${entry.product.name}`)
      .join(' + ');

    const newOrder: DeliveryOrder = {
      id: `PED-${Date.now().toString(36).toUpperCase().slice(-6)}`,
      customerName: payload.customerName,
      inviteCode: currentUser?.inviteCode || '',
      address: payload.address,
      neighborhood: payload.neighborhood,
      itemsSummary: summary,
      total,
      paymentMethod: payload.paymentMethod,
      changeFor: payload.changeFor,
      status: 'Preparando no Estoque',
      etaMinutes: 22,
      createdAt: new Date().toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    const updatedProducts = products
      .map((prod) => {
        const bought = cart.find((c) => c.product.id === prod.id);
        if (!bought) return null;
        return { ...prod, stock: Math.max(0, prod.stock - bought.quantity) };
      })
      .filter((p): p is ProductItem => p !== null);

    setProducts((prev) =>
      prev.map((prod) => updatedProducts.find((u) => u.id === prod.id) ?? prod)
    );
    setOrders((prev) => [newOrder, ...prev]);
    setCart([]);

    persist(async () => {
      await upsertOrder(newOrder);
      await upsertProducts(updatedProducts);
    });
  };

  const handleUpdateOrderStatus = (orderId: string, nextStatus: OrderStatus) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target) return;
    const updated: DeliveryOrder = { ...target, status: nextStatus };
    setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
    persist(() => upsertOrder(updated));
  };

  // Tela Inicial antes de autenticar: apenas Entre, Cadastre, Biometria e Reconhecimento Facial
  if (!currentUser) {
    return (
      <AuthScreen
        accounts={accounts}
        hasAdmin={hasAdmin}
        online={online}
        onRefreshAccounts={async () => {
          const remote = await refresh();
          return remote ? remote.accounts : null;
        }}
        onLoginSuccess={handleLoginSuccess}
        onRegisterAccount={handleRegisterAccount}
      />
    );
  }

  const isAdmin = currentUser.role === 'admin';
  const showLiveDelivery = isAdmin || visibility.showLiveDeliveryCard;
  const showCategoryTabs = isAdmin || visibility.showCategoryTabs;
  const showColdFilter = isAdmin || visibility.showColdFilter;
  const showSearchBar = isAdmin || visibility.showSearchBar;
  const showCartDrawer = isAdmin || visibility.showCartDrawer;
  const showOrderHistory = isAdmin || visibility.showOrderHistory;

  const filteredProducts = products.filter((p) => {
    const catOk =
      !showCategoryTabs || selectedCategory === 'todos' || p.category === selectedCategory;
    const coldOk = !showColdFilter || !onlyCold || Boolean(p.isCold);
    const term = showSearchBar ? searchTerm.trim().toLowerCase() : '';
    const searchOk =
      !term ||
      p.name.toLowerCase().includes(term) ||
      p.badge.toLowerCase().includes(term);
    return catOk && coldOk && searchOk;
  });

  const cartTotalItems = cart.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <div className="app-shell min-h-screen bg-[#050505] text-[#FFFBEB]">
      <BrandHeader
        online={online}
        currentUser={currentUser}
        activeMode={activeMode}
        onChangeMode={setActiveMode}
        onLogout={handleLogout}
        cartCount={cartTotalItems}
        showCartButton={showCartDrawer}
        onOpenCart={() => setIsCartOpen(true)}
      />

      {/* Hero Banner */}
      <section className="relative overflow-hidden border-b border-[#FACC15]/20 bg-gradient-to-br from-[#050505] via-[#0D0D10] to-[#050505]">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#FACC15]/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-[#CA8A04]/15 blur-3xl" />

        <div className="app-container relative mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:items-center">
          <div className={`space-y-4 ${showLiveDelivery ? 'lg:col-span-7' : 'lg:col-span-12'}`}>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#FACC15]/40 bg-[#FACC15]/15 px-3.5 py-1 text-xs font-bold text-[#FEF08A]">
              <Sparkles className="h-3.5 w-3.5 text-[#FACC15]" />
              <span>{BRAND_INFO.subtitle} • Entrega Relâmpago</span>
            </div>

            <h1 className="font-display-condensed text-4xl font-extrabold uppercase leading-[1.02] tracking-tight text-[#FFFBEB] sm:text-6xl">
              Bebidas Trincando, Congelados &amp;{' '}
              <span className="bg-gradient-to-r from-[#FACC15] via-[#FEF08A] to-[#CA8A04] bg-clip-text text-transparent">
                Comes e Bebes na Sua Porta
              </span>
            </h1>

            <p className="max-w-2xl text-sm leading-relaxed text-[#FEF08A]/85 sm:text-base">
              Vitrine e delivery do Palácio Bebidas com bebidas geladas, congelados,
              comes e bebes e acompanhamento de pedidos em tempo real.
            </p>
          </div>

          {/* Card Ao Vivo de Delivery (controlado pelo Administrador para usuários) */}
          {showLiveDelivery && (
            <div className="card-surface rounded-2xl border border-[#FACC15]/25 bg-[#0D0D10]/95 p-5 shadow-2xl lg:col-span-5">
              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#FACC15]/30 bg-[#050505] p-0.5">
                    <img
                      src={PALACIO_LOGO_URL}
                      alt="Palácio Bebidas"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <span className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#FFFBEB]">
                    <Truck className="h-4 w-4 text-[#FACC15]" />
                    <span>Rastreio de Delivery ao Vivo</span>
                  </span>
                </div>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                  OPERANDO
                </span>
              </div>

              {showOrderHistory ? (
                <div className="mt-4 space-y-3">
                  {orders.slice(0, 2).map((ord) => (
                    <div
                      key={ord.id}
                      className="card-dark rounded-xl border border-white/10 bg-[#050505] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-bold text-[#FACC15]">{ord.id}</span>
                        <span className="rounded bg-[#CA8A04]/25 px-2 py-0.5 text-[10px] font-bold text-[#FEF08A]">
                          {ord.status}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs font-bold text-[#FFFBEB]">
                        {ord.customerName} — {ord.neighborhood}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-[#FEF08A]/70">
                        {ord.itemsSummary}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-[#FEF08A]/70">Previsão: {ord.etaMinutes} min</span>
                        <span className="font-bold text-[#FACC15]">
                          R$ {ord.total.toFixed(2).replace('.', ',')}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-xs text-[#FEF08A]/75">
                  Acompanhamento de pedidos oculto para este perfil.
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Conteúdo Principal */}
      <main className="app-container mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {isAdmin && activeMode === 'admin' ? (
          <AdminPanel
            products={products}
            inviteCodes={inviteCodes}
            orders={orders}
            visibility={visibility}
            onToggleVisibility={handleToggleVisibility}
            onGenerateInviteCode={handleGenerateInviteCode}
            onAddProduct={handleAddProduct}
            onAdjustStock={handleAdjustStock}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            pixKey={settings.pixKey}
            deliveryFee={settings.deliveryFee}
            onSaveStoreSettings={handleSaveStoreSettings}
            onVoltar={() => setActiveMode('cliente')}
          />
        ) : (
          <div className="space-y-6">
            {/* Barra de Categorias + Filtro Geladas + Busca (respeita visibilidade configurada pelo Admin) */}
            {(showCategoryTabs || showColdFilter || showSearchBar) && (
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="flex flex-wrap items-center gap-2">
                  {showCategoryTabs &&
                    CATEGORY_TABS.map((tab) => {
                      const active = selectedCategory === tab.key;
                      return (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => setSelectedCategory(tab.key)}
                          className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                            active
                              ? 'border-[#FACC15] bg-[#FACC15] text-[#050505] shadow-md shadow-[#FACC15]/25'
                              : 'border-white/10 bg-[#0D0D10] text-[#FEF08A]/85 hover:border-[#FACC15]/40 hover:text-[#FFFBEB]'
                          }`}
                        >
                          {tab.icon}
                          <span>{tab.label}</span>
                        </button>
                      );
                    })}

                  {showColdFilter && (
                    <button
                      type="button"
                      onClick={() => setOnlyCold((v) => !v)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                        onlyCold
                          ? 'border-[#FACC15] bg-[#FACC15] text-[#050505]'
                          : 'border-[#FACC15]/30 bg-[#0D0D10] text-[#FACC15] hover:border-[#FACC15]/60'
                      }`}
                    >
                      <Snowflake className="h-3.5 w-3.5" />
                      <span>Só Geladas</span>
                    </button>
                  )}
                </div>

                {showSearchBar && (
                  <div className="relative w-full lg:w-72">
                    <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-[#FACC15]" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Buscar bebida, congelado, lanche..."
                      className="w-full rounded-xl border border-white/15 bg-[#0D0D10] py-2 pl-10 pr-4 text-xs text-[#FFFBEB] outline-none focus:border-[#FACC15]"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Grade de Produtos */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {filteredProducts.map((prod) => (
                <article
                  key={prod.id}
                  className="card-surface group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0D0D10] p-5 transition hover:-translate-y-0.5 hover:border-[#FACC15]/55"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-lg border border-[#FACC15]/25 bg-[#FACC15]/15 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#FACC15]">
                        {prod.badge}
                      </span>
                      <span className="font-mono text-[11px] text-[#FEF08A]/70">
                        Est: {prod.stock}
                      </span>
                    </div>

                    <h3 className="mt-3 text-sm font-bold leading-snug text-[#FFFBEB]">
                      {prod.name}
                    </h3>
                    <p className="mt-1 text-xs text-[#FEF08A]/75">
                      {prod.unitLabel} • {prod.temperatureNote}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-white/10 pt-4">
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-[#FEF08A]/70">
                        Preço unitário
                      </span>
                      <span className="font-display-condensed text-2xl font-extrabold text-[#FACC15]">
                        R$ {prod.price.toFixed(2).replace('.', ',')}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAddToCart(prod)}
                      disabled={prod.stock <= 0}
                      className="btn-primary-orange inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FACC15] to-[#CA8A04] px-3.5 py-2.5 text-xs font-black text-[#050505] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" />
                      <span>{prod.stock > 0 ? 'Adicionar' : 'Esgotado'}</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </main>

      <footer className="mt-12 border-t border-[#FACC15]/20 bg-[#050505] py-6">
        <div className="app-container mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs text-[#FEF08A]/75 sm:flex-row sm:px-6">
          <div className="flex items-center gap-3">
            <img
              src={PALACIO_LOGO_URL}
              alt="Palácio Bebidas"
              className="h-8 w-8 rounded-lg border border-[#FACC15]/30 object-contain bg-[#0D0D10] p-0.5"
            />
            <span>
              <strong className="text-[#FFFBEB]">{BRAND_INFO.name}</strong> — {BRAND_INFO.subtitle} •
              Bebidas, Congelados, Comes e Bebes &amp; Delivery
            </span>
          </div>
          <span>
            <strong className="text-[#FACC15]">{BRAND_INFO.author}</strong> • Delivery em Divinópolis-MG
          </span>
        </div>
      </footer>

      {showCartDrawer && (
        <CartDrawer
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          cart={cart}
          loggedClientName={currentUser.name}
          loggedInviteCode={currentUser.inviteCode || ''}
          onRequireAuth={handleLogout}
          onUpdateQty={handleUpdateQty}
          onRemoveItem={handleRemoveItem}
          onCheckoutOrder={handleCheckoutOrder}
          pixKey={settings.pixKey}
          deliveryFee={settings.deliveryFee}
        />
      )}
    </div>
  );
}
