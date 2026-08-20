import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { dosyaAdiniCikar } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  try {
    const superAdmin = request.cookies.get('superAdmin')?.value;
    if (superAdmin !== 'true') {
      return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
    }
    const { data: dosyalar } = await getSupabaseAdmin().storage
      .from('menu-resimleri')
      .list('', { limit: 1000, sortBy: { column: 'name', order: 'asc' } });

    const storageDosyalari = (dosyalar || []).filter(d => d.name && d.id).map(d => d.name);

    const { data: ayarlar } = await getSupabaseAdmin().from('ayarlar').select('restoran_id, logo_url');
    const { data: kategoriler } = await getSupabaseAdmin().from('kategoriler').select('id, ad, restoran_id');
    const { data: urunler } = await getSupabaseAdmin().from('urunler').select('id, ad, resim_url, katagori, restoran_id');
    const { data: restoranlar } = await getSupabaseAdmin().from('restoranlar').select('id, ad, slug, aktif');

    const gecerliKategoriler = new Set(
      (kategoriler || []).map(k => `${k.restoran_id}:${k.ad}`)
    );
    const aktifRestoranIdleri = new Set(
      (restoranlar || []).filter(r => r.aktif).map(r => r.id)
    );

    const kullanilanDosyalar = new Set<string>();
    const silinecekUrunler: any[] = [];

    if (ayarlar) {
      for (const ayar of ayarlar) {
        const dosya = dosyaAdiniCikar(ayar.logo_url);
        if (dosya) kullanilanDosyalar.add(dosya);
      }
    }

    if (urunler) {
      for (const urun of urunler) {
        const kategoriVar = gecerliKategoriler.has(`${urun.restoran_id}:${urun.katagori}`);
        const restoranAktif = aktifRestoranIdleri.has(urun.restoran_id);

        if (urun.resim_url) {
          const dosya = dosyaAdiniCikar(urun.resim_url);
          if (kategoriVar && restoranAktif && dosya) {
            kullanilanDosyalar.add(dosya);
          }
        }

        if (!kategoriVar || !restoranAktif) {
          silinecekUrunler.push({
            id: urun.id,
            ad: urun.ad,
            kategori: urun.katagori,
            restoran_id: urun.restoran_id,
            sebep: !kategoriVar ? 'kategori yok' : 'restoran pasif/silinmiş',
          });
        }
      }
    }

    const kullanilmayanDosyalar = storageDosyalari.filter(d => !kullanilanDosyalar.has(d));

    return NextResponse.json({
      storage: {
        toplam: storageDosyalari.length,
        tumDosyalar: storageDosyalari,
        kullanilan: Array.from(kullanilanDosyalar),
        kullanilmayan: kullanilmayanDosyalar,
      },
      urunler: {
        toplam: urunler?.length || 0,
        silinecek: silinecekUrunler,
      },
      restoranlar: restoranlar || [],
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
