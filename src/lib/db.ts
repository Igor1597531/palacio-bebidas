import { supabase } from './supabase';
import {
  AppSettings,
  DeliveryOrder,
  InviteCodeRecord,
  ProductItem,
  RegisteredAccount,
} from '../types';
import { INITIAL_SETTINGS } from '../data/mockData';

export interface RemoteState {
  accounts: RegisteredAccount[];
  inviteCodes: InviteCodeRecord[];
  products: ProductItem[];
  orders: DeliveryOrder[];
  settings: AppSettings;
}

/* ---------- conversão app <-> tabelas ---------- */

const accountToRow = (a: RegisteredAccount) => ({
  id: a.id,
  name: a.name,
  identifier: a.identifier,
  password: a.password,
  role: a.role,
  invite_code: a.inviteCode ?? null,
  biometric_enabled: Boolean(a.biometricEnabled),
  face_id_enabled: Boolean(a.faceIdEnabled),
  created_at_label: a.createdAt,
});

const rowToAccount = (r: Record<string, unknown>): RegisteredAccount => ({
  id: String(r.id),
  name: String(r.name ?? ''),
  identifier: String(r.identifier ?? ''),
  password: String(r.password ?? ''),
  role: r.role === 'admin' ? 'admin' : 'usuario',
  inviteCode: r.invite_code ? String(r.invite_code) : undefined,
  biometricEnabled: Boolean(r.biometric_enabled),
  faceIdEnabled: Boolean(r.face_id_enabled),
  createdAt: String(r.created_at_label ?? ''),
});

const inviteToRow = (c: InviteCodeRecord) => ({
  code: c.code,
  client_name: c.clientName,
  phone: c.phone,
  created_at_label: c.createdAt,
  status: c.status,
  used_by: c.usedBy ?? null,
});

const rowToInvite = (r: Record<string, unknown>): InviteCodeRecord => ({
  code: String(r.code),
  clientName: String(r.client_name ?? ''),
  phone: String(r.phone ?? ''),
  createdAt: String(r.created_at_label ?? ''),
  status: r.status === 'Ativado' ? 'Ativado' : 'Disponível',
  usedBy: r.used_by ? String(r.used_by) : undefined,
});

const productToRow = (p: ProductItem) => ({
  id: p.id,
  name: p.name,
  category: p.category,
  price: p.price,
  stock: p.stock,
  unit_label: p.unitLabel,
  badge: p.badge,
  temperature_note: p.temperatureNote,
  is_cold: Boolean(p.isCold),
  sort_order: p.sortOrder ?? 0,
});

const rowToProduct = (r: Record<string, unknown>): ProductItem => ({
  id: String(r.id),
  name: String(r.name ?? ''),
  category: (r.category as ProductItem['category']) ?? 'bebidas',
  price: Number(r.price ?? 0),
  stock: Number(r.stock ?? 0),
  unitLabel: String(r.unit_label ?? ''),
  badge: String(r.badge ?? ''),
  temperatureNote: String(r.temperature_note ?? ''),
  isCold: Boolean(r.is_cold),
  sortOrder: Number(r.sort_order ?? 0),
});

const orderToRow = (o: DeliveryOrder) => ({
  id: o.id,
  customer_name: o.customerName,
  invite_code: o.inviteCode,
  address: o.address,
  neighborhood: o.neighborhood,
  items_summary: o.itemsSummary,
  total: o.total,
  payment_method: o.paymentMethod ?? null,
  change_for: o.changeFor ?? null,
  status: o.status,
  eta_minutes: o.etaMinutes,
  created_at_label: o.createdAt,
});

const rowToOrder = (r: Record<string, unknown>): DeliveryOrder => ({
  id: String(r.id),
  customerName: String(r.customer_name ?? ''),
  inviteCode: String(r.invite_code ?? ''),
  address: String(r.address ?? ''),
  neighborhood: String(r.neighborhood ?? ''),
  itemsSummary: String(r.items_summary ?? ''),
  total: Number(r.total ?? 0),
  paymentMethod: (r.payment_method as DeliveryOrder['paymentMethod']) ?? undefined,
  changeFor: r.change_for ? String(r.change_for) : undefined,
  status: (r.status as DeliveryOrder['status']) ?? 'Preparando no Estoque',
  etaMinutes: Number(r.eta_minutes ?? 22),
  createdAt: String(r.created_at_label ?? ''),
});

const settingsToRow = (s: AppSettings) => ({
  id: 1,
  visibility: s.visibility,
  pix_key: s.pixKey,
  delivery_fee: s.deliveryFee,
});

const rowToSettings = (r: Record<string, unknown> | null): AppSettings => {
  if (!r) return INITIAL_SETTINGS;
  return {
    visibility: {
      ...INITIAL_SETTINGS.visibility,
      ...((r.visibility as Partial<AppSettings['visibility']>) ?? {}),
    },
    pixKey: String(r.pix_key ?? INITIAL_SETTINGS.pixKey),
    deliveryFee: Number(r.delivery_fee ?? INITIAL_SETTINGS.deliveryFee),
  };
};

/* ---------- leitura completa ---------- */

export async function fetchAll(): Promise<RemoteState> {
  if (!supabase) throw new Error('Supabase não configurado');
  const [profiles, invites, products, orders, settings] = await Promise.all([
    supabase.from('profiles').select('*').order('created_ts', { ascending: true }),
    supabase.from('invite_codes').select('*').order('created_ts', { ascending: false }),
    supabase.from('products').select('*').order('sort_order', { ascending: true }),
    supabase.from('orders').select('*').order('created_ts', { ascending: false }),
    supabase.from('app_settings').select('*').eq('id', 1).maybeSingle(),
  ]);
  const firstError =
    profiles.error || invites.error || products.error || orders.error || settings.error;
  if (firstError) throw firstError;
  return {
    accounts: (profiles.data ?? []).map(rowToAccount),
    inviteCodes: (invites.data ?? []).map(rowToInvite),
    products: (products.data ?? []).map(rowToProduct),
    orders: (orders.data ?? []).map(rowToOrder),
    settings: rowToSettings(settings.data as Record<string, unknown> | null),
  };
}

/* ---------- gravações ---------- */

function must(error: unknown) {
  if (error) throw error;
}

export async function insertProfile(account: RegisteredAccount): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('profiles').insert(accountToRow(account));
  must(error);
}

/** Ativa o código só se ele ainda estiver Disponível. Retorna false se outro aparelho usou antes. */
export async function activateInviteCode(code: string, usedBy: string): Promise<boolean> {
  if (!supabase) return true;
  const { data, error } = await supabase
    .from('invite_codes')
    .update({ status: 'Ativado', used_by: usedBy })
    .eq('code', code)
    .eq('status', 'Disponível')
    .select('code');
  must(error);
  return Boolean(data && data.length > 0);
}

export async function upsertInvite(record: InviteCodeRecord): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('invite_codes').upsert(inviteToRow(record));
  must(error);
}

export async function upsertProduct(product: ProductItem): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('products').upsert(productToRow(product));
  must(error);
}

export async function upsertProducts(products: ProductItem[]): Promise<void> {
  if (!supabase || products.length === 0) return;
  const { error } = await supabase.from('products').upsert(products.map(productToRow));
  must(error);
}

export async function upsertOrder(order: DeliveryOrder): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('orders').upsert(orderToRow(order));
  must(error);
}

export async function upsertSettings(settings: AppSettings): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('app_settings').upsert(settingsToRow(settings));
  must(error);
}
