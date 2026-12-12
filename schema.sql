-- ============================================================
-- Palácio Bebidas v2 — banco de dados (Supabase)
-- Cole este arquivo INTEIRO no SQL Editor do Supabase e aperte Run.
-- Pode rodar de novo sem medo: não duplica e não apaga os dados.
-- ============================================================

-- ---------- Tabelas ----------

create table if not exists public.profiles (
  id text primary key,
  name text not null default '',
  identifier text not null unique,
  password text not null default '',
  role text not null default 'usuario' check (role in ('admin', 'usuario')),
  invite_code text,
  biometric_enabled boolean not null default false,
  face_id_enabled boolean not null default false,
  created_at_label text not null default '',
  created_ts timestamptz not null default now()
);

-- Só pode existir 1 administrador
create unique index if not exists profiles_one_admin
  on public.profiles (role) where role = 'admin';

create table if not exists public.invite_codes (
  code text primary key,
  client_name text not null default '',
  phone text not null default '',
  created_at_label text not null default '',
  status text not null default 'Disponível' check (status in ('Disponível', 'Ativado')),
  used_by text,
  created_ts timestamptz not null default now()
);

create table if not exists public.products (
  id text primary key,
  name text not null default '',
  category text not null default 'bebidas',
  price numeric not null default 0,
  stock integer not null default 0,
  unit_label text not null default '',
  badge text not null default '',
  temperature_note text not null default '',
  is_cold boolean not null default false,
  sort_order double precision not null default 0,
  created_ts timestamptz not null default now()
);

create table if not exists public.orders (
  id text primary key,
  customer_name text not null default '',
  invite_code text not null default '',
  address text not null default '',
  neighborhood text not null default '',
  items_summary text not null default '',
  total numeric not null default 0,
  payment_method text,
  change_for text,
  status text not null default 'Preparando no Estoque',
  eta_minutes integer not null default 22,
  created_at_label text not null default '',
  created_ts timestamptz not null default now()
);

create table if not exists public.app_settings (
  id integer primary key check (id = 1),
  visibility jsonb not null default '{}'::jsonb,
  pix_key text not null default '',
  delivery_fee numeric not null default 7.90
);

-- ---------- Segurança (RLS) ----------
-- O app usa a chave anon (pública) direto do navegador, igual aos outros
-- apps do Mauro. As policies são permissivas de propósito nesta fase.

alter table public.profiles     enable row level security;
alter table public.invite_codes enable row level security;
alter table public.products     enable row level security;
alter table public.orders       enable row level security;
alter table public.app_settings enable row level security;

drop policy if exists "palacio_all_profiles"     on public.profiles;
drop policy if exists "palacio_all_invite_codes" on public.invite_codes;
drop policy if exists "palacio_all_products"     on public.products;
drop policy if exists "palacio_all_orders"       on public.orders;
drop policy if exists "palacio_all_app_settings" on public.app_settings;

create policy "palacio_all_profiles"     on public.profiles
  for all to anon, authenticated using (true) with check (true);
create policy "palacio_all_invite_codes" on public.invite_codes
  for all to anon, authenticated using (true) with check (true);
create policy "palacio_all_products"     on public.products
  for all to anon, authenticated using (true) with check (true);
create policy "palacio_all_orders"       on public.orders
  for all to anon, authenticated using (true) with check (true);
create policy "palacio_all_app_settings" on public.app_settings
  for all to anon, authenticated using (true) with check (true);

-- ---------- GRANTs (OBRIGATÓRIO) ----------
-- Sem isto o Supabase responde 401 "permission denied for table ..."
-- e o app fica em Modo local, mesmo com as policies certas.

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete
  on public.profiles, public.invite_codes, public.products,
     public.orders, public.app_settings
  to anon, authenticated;

-- ---------- Realtime (atualização ao vivo entre aparelhos) ----------

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'profiles'
  ) then
    alter publication supabase_realtime add table public.profiles;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'invite_codes'
  ) then
    alter publication supabase_realtime add table public.invite_codes;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'products'
  ) then
    alter publication supabase_realtime add table public.products;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'app_settings'
  ) then
    alter publication supabase_realtime add table public.app_settings;
  end if;
end $$;

-- ---------- Dados iniciais (seed) ----------
-- on conflict do nothing: rodar de novo NÃO duplica nem sobrescreve.

insert into public.profiles
  (id, name, identifier, password, role, invite_code, biometric_enabled, face_id_enabled, created_at_label)
values
  ('ADM-DEMO-01', 'Administrador Palácio', 'admin@palaciobebidas.app', 'Admin123', 'admin', null, true, true, 'Conta demo'),
  ('USR-DEMO-01', 'Cliente Demo', 'cliente@exemplo.app', 'Cliente123', 'usuario', 'PAL-1234', true, true, 'Conta demo')
on conflict do nothing;

insert into public.invite_codes (code, client_name, phone, created_at_label, status)
values ('PAL-1234', 'Código livre para teste', '', 'Conta demo', 'Disponível')
on conflict (code) do nothing;

insert into public.products
  (id, name, category, price, stock, unit_label, badge, temperature_note, is_cold, sort_order)
values
  ('PRD-01', 'Combo Cerveja Puro Malte Trincando (12x 350ml)', 'bebidas', 54.90, 48, 'Pack 12 latas', '-18°C / Gelada', 'Câmara fria -2°C', true, 1),
  ('PRD-02', 'Gin Tropical + Tônica & Gelo em Cubos 3kg', 'bebidas', 79.00, 22, 'Kit Festa', 'Delivery Flash', 'Pronto p/ servir', true, 2),
  ('PRD-03', 'Picanha Suína & Linguiça Artesanal Congelada 1,2kg', 'congelados', 62.50, 19, 'Bandeja 1,2kg', '-18°C Congelado', 'Ultrafreezer -20°C', false, 3),
  ('PRD-04', 'Pizza Artesanal Calabresa & Cheddar (Congelada)', 'congelados', 34.90, 31, 'Unidade 460g', 'Assa em 12 min', 'Congelado -18°C', false, 4),
  ('PRD-05', 'Tábua de Comes & Bebes: Salgadinhos, Queijos e Azeitonas', 'comes_e_bebes', 68.00, 15, 'Box 850g', 'Mais Vendido', 'Fresco / Selado', false, 5),
  ('PRD-06', 'Porção Batata Canoa Crocante + Molho Especial da Casa', 'comes_e_bebes', 29.90, 27, 'Porção 500g', 'Quentinho / Combo', 'Montagem expressa', false, 6),
  ('PRD-07', 'Carvão Premium, Acendedor e Copos Descartáveis 100un', 'mercearia', 38.00, 40, 'Kit Churrasco', 'Essenciais', 'Estoque seco', false, 7),
  ('PRD-08', 'Água Mineral com Gás + Energético 2L + Snacks Variados', 'mercearia', 32.50, 36, 'Combo', 'Reposição Rápida', 'Pronto p/ envio', true, 8)
on conflict (id) do nothing;

insert into public.app_settings (id, visibility, pix_key, delivery_fee)
values (
  1,
  '{"showLiveDeliveryCard":true,"showColdFilter":true,"showSearchBar":true,"showCartDrawer":true,"showCategoryTabs":true,"showOrderHistory":true}'::jsonb,
  '00.123.456/0001-99 (EXEMPLO — trocar no painel)',
  7.90
)
on conflict (id) do nothing;
