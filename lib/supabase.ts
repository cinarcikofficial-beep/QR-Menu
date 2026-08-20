import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('NEXT_PUBLIC_SUPABASE_URL ve NEXT_PUBLIC_SUPABASE_ANON_KEY tanımlı olmalıdır');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export async function getRestoranBySlug(slug: string) {
  const { data, error } = await supabase
    .from('restoranlar')
    .select('id, ad, slug, logo_url, alt_baslik, aktif, dizayn, anlasma_bitis')
    .eq('slug', slug)
    .eq('aktif', true)
    .single();
  return { data, error };
}

export function dosyaAdiniCikar(url: string | null): string | null {
  if (!url) return null;
  const temizUrl = url.split('?')[0];
  const parcalar = temizUrl.split('/');
  const indeks = parcalar.indexOf('menu-resimleri');
  if (indeks === -1 || indeks >= parcalar.length - 1) return null;
  return parcalar.slice(indeks + 1).join('/');
}

export async function storageDenSil(url: string | null): Promise<void> {
  if (!url) return;
  const dosya = dosyaAdiniCikar(url);
  if (!dosya) return;
  await supabase.storage.from('menu-resimleri').remove([dosya]);
}
