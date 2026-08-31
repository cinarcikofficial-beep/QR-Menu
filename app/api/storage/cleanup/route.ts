import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, resimReferansKontrol } from "@/lib/supabaseAdmin";
import { dosyaAdiniCikar } from "@/lib/supabase";

async function tumDosyalariListele(): Promise<string[]> {
  const { data } = await getSupabaseAdmin()
    .storage.from("menu-resimleri")
    .list("", { limit: 1000, sortBy: { column: "name", order: "asc" } });

  if (!data) return [];
  return data.filter((d) => d.name && d.id).map((d) => d.name);
}

export async function POST(request: NextRequest) {
  try {
    const superAdmin = request.cookies.get("superAdmin")?.value;
    if (superAdmin !== "true") {
      return NextResponse.json(
        { success: false, error: "Yetkisiz erişim" },
        { status: 401 },
      );
    }
    const sonuc = {
      storage: { toplam: 0, silinen: [] as string[], hatali: [] as string[] },
      urunler: { toplam: 0, silinen: [] as number[], hatali: [] as string[] },
    };

    // 1. STORAGE TEMİZLİĞİ
    const storageDosyalari = await tumDosyalariListele();
    sonuc.storage.toplam = storageDosyalari.length;

    const kullanilanDosyalar = new Set<string>();

    const { data: ayarlar } = await getSupabaseAdmin()
      .from("ayarlar")
      .select("logo_url");
    if (ayarlar) {
      for (const ayar of ayarlar) {
        const dosya = dosyaAdiniCikar(ayar.logo_url);
        if (dosya) kullanilanDosyalar.add(dosya);
      }
    }

    const { data: urunResimleri } = await getSupabaseAdmin()
      .from("urunler")
      .select("resim_url");
    if (urunResimleri) {
      for (const urun of urunResimleri) {
        const dosya = dosyaAdiniCikar(urun.resim_url);
        if (dosya) kullanilanDosyalar.add(dosya);
      }
    }

    const kullanilmayanDosyalar = storageDosyalari.filter(
      (d) => !kullanilanDosyalar.has(d),
    );

    for (const dosya of kullanilmayanDosyalar) {
      const { error } = await getSupabaseAdmin()
        .storage.from("menu-resimleri")
        .remove([dosya]);
      if (error) {
        sonuc.storage.hatali.push(dosya);
      } else {
        sonuc.storage.silinen.push(dosya);
      }
    }

    // 2. GEÇERSİZ ÜRÜN TEMİZLİĞİ
    const { data: tumKategoriler } = await getSupabaseAdmin()
      .from("kategoriler")
      .select("id, ad, restoran_id");
    const { data: tumUrunler } = await getSupabaseAdmin()
      .from("urunler")
      .select("id, katagori, restoran_id, resim_url");
    const { data: aktifRestoranlar } = await getSupabaseAdmin()
      .from("restoranlar")
      .select("id")
      .eq("aktif", true);

    if (tumUrunler && tumUrunler.length > 0) {
      sonuc.urunler.toplam = tumUrunler.length;

      const gecerliKategoriler = new Set(
        (tumKategoriler || []).map((k) => `${k.restoran_id}:${k.ad}`),
      );
      const aktifRestoranIdleri = new Set(
        (aktifRestoranlar || []).map((r) => r.id),
      );

      for (const urun of tumUrunler) {
        const kategoriVar = gecerliKategoriler.has(
          `${urun.restoran_id}:${urun.katagori}`,
        );
        const restoranAktif = aktifRestoranIdleri.has(urun.restoran_id);

        if (!kategoriVar || !restoranAktif) {
          if (urun.resim_url) {
            const referans = await resimReferansKontrol(urun.resim_url);
            if (referans.kullanilmiyor) {
              const dosya = dosyaAdiniCikar(urun.resim_url);
              if (dosya)
                await getSupabaseAdmin()
                  .storage.from("menu-resimleri")
                  .remove([dosya]);
            }
          }
          const { error } = await getSupabaseAdmin()
            .from("urunler")
            .delete()
            .eq("id", urun.id);
          if (error) {
            sonuc.urunler.hatali.push(`Ürün #${urun.id}: ${error.message}`);
          } else {
            sonuc.urunler.silinen.push(urun.id);
          }
        }
      }
    }

    return NextResponse.json({ success: true, ...sonuc });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 },
    );
  }
}
