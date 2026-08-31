import { createClient, SupabaseClient } from "@supabase/supabase-js";

let _client: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  if (_client) return _client;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY tanımlı olmalıdır");
  }

  _client = createClient(url, key);
  return _client;
}

/**
 * Bir resim URL'sinin başka tablolarda (urunler, ayarlar, restoranlar) kullanılıp kullanılmadığını kontrol eder.
 * Query parametrelerini (?t=...) strip ederek ham URL ile eşleşme yapar.
 * returns: { kullanilmiyor: boolean, referansSayisi: number }
 */
export async function resimReferansKontrol(
  url: string | null,
): Promise<{ kullanilmiyor: boolean; referansSayisi: number }> {
  if (!url) return { kullanilmiyor: true, referansSayisi: 0 };

  const hamUrl = url.split("?")[0];
  const admin = getSupabaseAdmin();

  const [urunlerSonuc, ayarlarSonuc, restoranlarSonuc] = await Promise.all([
    admin
      .from("urunler")
      .select("id", { count: "exact", head: true })
      .like("resim_url", `${hamUrl}%`),
    admin
      .from("ayarlar")
      .select("restoran_id", { count: "exact", head: true })
      .like("logo_url", `${hamUrl}%`),
    admin
      .from("restoranlar")
      .select("id", { count: "exact", head: true })
      .like("logo_url", `${hamUrl}%`),
  ]);

  const toplam =
    (urunlerSonuc.count || 0) +
    (ayarlarSonuc.count || 0) +
    (restoranlarSonuc.count || 0);

  return { kullanilmiyor: toplam === 0, referansSayisi: toplam };
}
