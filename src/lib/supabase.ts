import { createClient, SupabaseClient } from '@supabase/supabase-js';

// As chaves vêm das variáveis de Build do Cloudflare (ou do .env no Bolt).
// Nomes EXATOS: VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY (com EY no final).
const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

// Aceita a URL mesmo se colarem com /rest/v1/ no final por engano.
const url = rawUrl ? rawUrl.replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '') : undefined;

export const isSupabaseConfigured = Boolean(
  url && rawKey && url.startsWith('https://') && rawKey.length > 20
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url as string, rawKey as string)
  : null;
