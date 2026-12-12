export type CategoryKey =
  | 'todos'
  | 'bebidas'
  | 'congelados'
  | 'comes_e_bebes'
  | 'mercearia';

export type OrderStatus =
  | 'Preparando no Estoque'
  | 'Em Rota de Entrega'
  | 'Entregue';

export type PaymentMethod = 'PIX' | 'Cartão na Entrega' | 'Dinheiro';

export type UserRole = 'admin' | 'usuario';

export type AuthMethod = 'credenciais' | 'biometria' | 'facial';

export interface RegisteredAccount {
  id: string;
  name: string;
  identifier: string; // e-mail, telefone ou usuário
  password: string;
  role: UserRole;
  inviteCode?: string;
  biometricEnabled?: boolean;
  faceIdEnabled?: boolean;
  createdAt: string;
}

export interface UserVisibilitySettings {
  showLiveDeliveryCard: boolean;
  showColdFilter: boolean;
  showSearchBar: boolean;
  showCartDrawer: boolean;
  showCategoryTabs: boolean;
  showOrderHistory: boolean;
}

export interface ProductItem {
  id: string;
  name: string;
  category: Exclude<CategoryKey, 'todos'>;
  price: number;
  stock: number;
  unitLabel: string;
  badge: string;
  temperatureNote: string;
  isCold?: boolean;
  sortOrder?: number;
}

export interface InviteCodeRecord {
  code: string;
  clientName: string;
  phone: string;
  createdAt: string;
  status: 'Disponível' | 'Ativado';
  usedBy?: string;
}

export interface CartEntry {
  product: ProductItem;
  quantity: number;
}

export interface DeliveryOrder {
  id: string;
  customerName: string;
  inviteCode: string;
  address: string;
  neighborhood: string;
  itemsSummary: string;
  total: number;
  paymentMethod?: PaymentMethod;
  changeFor?: string;
  status: OrderStatus;
  etaMinutes: number;
  createdAt: string;
}

export interface AppSettings {
  visibility: UserVisibilitySettings;
  pixKey: string;
  deliveryFee: number;
}
