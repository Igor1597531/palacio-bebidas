import {
  AppSettings,
  ProductItem,
  InviteCodeRecord,
  DeliveryOrder,
  RegisteredAccount,
  UserVisibilitySettings,
} from '../types';
import palacioLogoImg from '../assets/palacio-logo.png';

export const PALACIO_LOGO_URL: string = palacioLogoImg;

export const BRAND_INFO = {
  name: 'Palácio Bebidas',
  subtitle: 'Adega & Delivery | Divinópolis-MG',
  tagline: 'Bebidas Trincando • Congelados -18°C • Comes e Bebes',
  author: 'By Fabiano Aquino',
  city: 'Divinópolis',
};

export const INITIAL_VISIBILITY: UserVisibilitySettings = {
  showLiveDeliveryCard: true,
  showColdFilter: true,
  showSearchBar: true,
  showCartDrawer: true,
  showCategoryTabs: true,
  showOrderHistory: true,
};

// Chave PIX de EXEMPLO: o administrador troca pela de verdade no painel.
export const EXAMPLE_PIX_KEY = '00.123.456/0001-99 (EXEMPLO — trocar no painel)';

export const INITIAL_SETTINGS: AppSettings = {
  visibility: INITIAL_VISIBILITY,
  pixKey: EXAMPLE_PIX_KEY,
  deliveryFee: 7.9,
};

// Contas demo (iguais ao seed do schema.sql). Troque as senhas depois do teste.
export const INITIAL_ACCOUNTS: RegisteredAccount[] = [
  {
    id: 'ADM-DEMO-01',
    name: 'Administrador Palácio',
    identifier: 'admin@palaciobebidas.app',
    password: 'Admin123',
    role: 'admin',
    biometricEnabled: true,
    faceIdEnabled: true,
    createdAt: 'Conta demo',
  },
  {
    id: 'USR-DEMO-01',
    name: 'Cliente Demo',
    identifier: 'cliente@exemplo.app',
    password: 'Cliente123',
    role: 'usuario',
    inviteCode: 'PAL-1234',
    biometricEnabled: true,
    faceIdEnabled: true,
    createdAt: 'Conta demo',
  },
];

export const INITIAL_PRODUCTS: ProductItem[] = [
  {
    id: 'PRD-01',
    name: 'Combo Cerveja Puro Malte Trincando (12x 350ml)',
    category: 'bebidas',
    price: 54.9,
    stock: 48,
    unitLabel: 'Pack 12 latas',
    badge: '-18°C / Gelada',
    temperatureNote: 'Câmara fria -2°C',
    isCold: true,
    sortOrder: 1,
  },
  {
    id: 'PRD-02',
    name: 'Gin Tropical + Tônica & Gelo em Cubos 3kg',
    category: 'bebidas',
    price: 79.0,
    stock: 22,
    unitLabel: 'Kit Festa',
    badge: 'Delivery Flash',
    temperatureNote: 'Pronto p/ servir',
    isCold: true,
    sortOrder: 2,
  },
  {
    id: 'PRD-03',
    name: 'Picanha Suína & Linguiça Artesanal Congelada 1,2kg',
    category: 'congelados',
    price: 62.5,
    stock: 19,
    unitLabel: 'Bandeja 1,2kg',
    badge: '-18°C Congelado',
    temperatureNote: 'Ultrafreezer -20°C',
    isCold: false,
    sortOrder: 3,
  },
  {
    id: 'PRD-04',
    name: 'Pizza Artesanal Calabresa & Cheddar (Congelada)',
    category: 'congelados',
    price: 34.9,
    stock: 31,
    unitLabel: 'Unidade 460g',
    badge: 'Assa em 12 min',
    temperatureNote: 'Congelado -18°C',
    isCold: false,
    sortOrder: 4,
  },
  {
    id: 'PRD-05',
    name: 'Tábua de Comes & Bebes: Salgadinhos, Queijos e Azeitonas',
    category: 'comes_e_bebes',
    price: 68.0,
    stock: 15,
    unitLabel: 'Box 850g',
    badge: 'Mais Vendido',
    temperatureNote: 'Fresco / Selado',
    isCold: false,
    sortOrder: 5,
  },
  {
    id: 'PRD-06',
    name: 'Porção Batata Canoa Crocante + Molho Especial da Casa',
    category: 'comes_e_bebes',
    price: 29.9,
    stock: 27,
    unitLabel: 'Porção 500g',
    badge: 'Quentinho / Combo',
    temperatureNote: 'Montagem expressa',
    isCold: false,
    sortOrder: 6,
  },
  {
    id: 'PRD-07',
    name: 'Carvão Premium, Acendedor e Copos Descartáveis 100un',
    category: 'mercearia',
    price: 38.0,
    stock: 40,
    unitLabel: 'Kit Churrasco',
    badge: 'Essenciais',
    temperatureNote: 'Estoque seco',
    isCold: false,
    sortOrder: 7,
  },
  {
    id: 'PRD-08',
    name: 'Água Mineral com Gás + Energético 2L + Snacks Variados',
    category: 'mercearia',
    price: 32.5,
    stock: 36,
    unitLabel: 'Combo',
    badge: 'Reposição Rápida',
    temperatureNote: 'Pronto p/ envio',
    isCold: true,
    sortOrder: 8,
  },
];

export const INITIAL_INVITE_CODES: InviteCodeRecord[] = [
  {
    code: 'PAL-1234',
    clientName: 'Código livre para teste',
    phone: '',
    createdAt: 'Conta demo',
    status: 'Disponível',
  },
];

// Sem pedidos de exemplo: a lista começa vazia.
export const INITIAL_ORDERS: DeliveryOrder[] = [];

// Conta lembrada neste aparelho (libera biometria/facial simuladas)
export const LAST_ACCOUNT_KEY = 'palacio_v2_last_account_id';
