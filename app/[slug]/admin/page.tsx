'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { supabase, getRestoranBySlug } from '@/lib/supabase';
import { resimKompres, logoIcinAyarlar, urunResmiIcinAyarlar } from '@/lib/imageCompress';
import Link from 'next/link';

async function storageUpload(dosyaAdi: string, dosya: Blob): Promise<string> {
  const arrayBuffer = await dosya.arrayBuffer();
  const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
  const res = await fetch('/api/admin/storage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      operation: 'upload',
      dosyaAdi,
      dosya: { base64, contentType: dosya.type },
    }),
  });
  const result = await res.json();
  if (!result.success) throw new Error(result.error);
  return result.publicUrl;
}

async function storageSil(url: string | null): Promise<void> {
  if (!url) return;
  await fetch('/api/admin/storage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ operation: 'delete', url }),
  });
}

export default function AdminPaneli() {
  const router = useRouter();
  const params = useParams();
  const slug = params.slug as string;
  const [yetkiliMi, setYetkiliMi] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [restoranId, setRestoranId] = useState<string | null>(null);
  const [restoranAd, setRestoranAd] = useState('');
  const [anlasmaBitis, setAnlasmaBitis] = useState<string | null>(null);

  // 📂 SEKME (TAB) KONTROLÜ İÇİN STATE
  const [aktifSekme, setAktifSekme] = useState<'ayarlar' | 'kategoriler' | 'urunler'>('ayarlar');

  // VERİ STATE'LERİ
  const [urunler, setUrunler] = useState<any[]>([]);
  const [kategoriler, setKategoriler] = useState<any[]>([]);
  const [adminAktifKategori, setAdminAktifKategori] = useState('HEPSİ');
  const [seciliDetayUrun, setSeciliDetayUrun] = useState<any | null>(null);
  const [logoYukleniyor, setLogoYukleniyor] = useState(false);
  const [urunResimYukleniyor, setUrunResimYukleniyor] = useState(false);

  // 🔔 TOAST BİLDİRİM
  const [toast, setToast] = useState<{ mesaj: string; tur: 'basari' | 'hata' | 'uyari' } | null>(null);
  const gosterToast = useCallback((mesaj: string, tur: 'basari' | 'hata' | 'uyari' = 'basari') => {
    setToast({ mesaj, tur });
    setTimeout(() => setToast(null), 3000);
  }, []);

  // ❓ ONAY MODALİ
  const [onayModal, setOnayModal] = useState<{ mesaj: string; onay: () => void; iptal: () => void } | null>(null);
  const onayIste = useCallback((mesaj: string) => new Promise<boolean>((resolve) => {
    setOnayModal({ mesaj, onay: () => { setOnayModal(null); resolve(true); }, iptal: () => { setOnayModal(null); resolve(false); } });
  }), []);

  // 📝 GENEL AYARLAR STATE'İ
  const [ayarlar, setAyarlar] = useState<any>({
    restoran_adi: '',
    alt_baslik: '',
    hosgeldiniz_baslik: '',
    hosgeldiniz_metin: '',
    logo_url: '',
    website: '',
    instagram: '',
    facebook: '',
    location: '',
    adress: '',
    google_yorum_url: '',
    goster_website: true,
    goster_instagram: true,
    goster_facebook: true,
    goster_location: true,
    goster_adress: true,
    goster_google_yorum: true
  });

  // KATEGORİ STATE'LERİ
  const [yeniKategoriAd, setYeniKategoriAd] = useState('');
  const [duzenlenenKategori, setDuzenlenenKategori] = useState<any | null>(null);

  // ÜRÜN STATE'LERİ
  const [yeniUrun, setYeniUrun] = useState({
    ad: '',
    fiyat: '',
    katagori: '',
    resim_url: '',
    aciklama: '',
    sira: 0,
    stokta: true
  });
  const [duzenlenenUrun, setDuzenlenenUrun] = useState<any | null>(null);

  // 🔐 GİRİŞ KONTROLÜ
  useEffect(() => {
    if (!slug) return;

    const oturumKontrol = async () => {
      try {
        const res = await fetch(`/api/auth/check?slug=${slug}`);
        if (!res.ok) {
          router.push(`/${slug}/admin/login`);
          return;
        }
        const data = await res.json();
        if (data.success) {
          setYetkiliMi(true);
          restoranBul(data.restoranId);
        } else {
          router.push(`/${slug}/admin/login`);
        }
      } catch {
        router.push(`/${slug}/admin/login`);
      }
    };

    oturumKontrol();
  }, [router, slug]);

  const restoranBul = async (onayliId?: string) => {
    const { data, error } = await getRestoranBySlug(slug);
    if (error || !data) {
      setYetkiliMi(false);
      setLoading(false);
      return;
    }
    setRestoranId(data.id);
    setRestoranAd(data.ad);
    setAnlasmaBitis(data.anlasma_bitis || null);
    veriGetir(data.id);
  };

  // 📥 VERİ ÇEKME FONKSİYONU
  const veriGetir = async (rid?: string) => {
    const id = rid || restoranId;
    if (!id) return;
    setLoading(true);
    try {
      let { data: ayarData } = await supabase.from('ayarlar').select('*').eq('restoran_id', id).single();

      if (!ayarData) {
        const insertRes = await fetch('/api/admin/ayarlar', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            operation: 'insert',
            restoran_id: id,
            data: {
              restoran_adi: restoranAd || '',
              goster_website: true,
              goster_instagram: true,
              goster_facebook: true,
              goster_location: true,
              goster_adress: true,
              goster_google_yorum: true,
            },
          }),
        });
        const insertResult = await insertRes.json();
        if (insertResult.success) {
          const { data: yeniData } = await supabase.from('ayarlar').select('*').eq('restoran_id', id).single();
          if (yeniData) ayarData = yeniData;
        }
      }

      if (ayarData) {
        setAyarlar({
          ...ayarData,
          goster_website: ayarData.goster_website ?? true,
          goster_instagram: ayarData.goster_instagram ?? true,
          goster_facebook: ayarData.goster_facebook ?? true,
          goster_location: ayarData.goster_location ?? true,
          goster_adress: ayarData.goster_adress ?? true,
          goster_google_yorum: ayarData.goster_google_yorum ?? true
        });
      }

      const { data: katData } = await supabase.from('kategoriler').select('*').eq('restoran_id', id).order('sira', { ascending: true }).order('id', { ascending: true });
      if (katData) setKategoriler(katData);

      const { data: urunData } = await supabase.from('urunler').select('*').eq('restoran_id', id).order('sira', { ascending: true });
      if (urunData) setUrunler(urunData);
    } catch (error: any) {
      console.error('Veri getirme hatası:', error);
    }
    setLoading(false);
  };

  // 🖼️ RESTORAN LOGOSU YÜKLEME
  const logoYukle = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    const file = files[0];
    setLogoYukleniyor(true);
    try {
      const sikistirilmis = await resimKompres(file, logoIcinAyarlar());
      const dosyaUzantisi = sikistirilmis.type === 'image/webp' ? 'webp' : 'jpg';
      const temizDosyaAdi = `logo-${Date.now()}.${dosyaUzantisi}`;

      const publicUrl = await storageUpload(temizDosyaAdi, sikistirilmis);
      const guncelUrl = `${publicUrl}?t=${Date.now()}`;

      if (ayarlar.logo_url) {
        await storageSil(ayarlar.logo_url);
      }
      setAyarlar((prev: any) => ({ ...prev, logo_url: guncelUrl }));

      const dbRes = await fetch('/api/admin/ayarlar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restoran_id: restoranId, operation: 'update', data: { logo_url: guncelUrl } }),
      });
      const dbResult = await dbRes.json();
      if (!dbResult.success) throw new Error(dbResult.error);
      gosterToast('Logo başarıyla güncellendi!');
    } catch (error: any) {
      gosterToast('Logo güncellenemedi: ' + error.message, 'hata');
    } finally {
      setLogoYukleniyor(false);
      e.target.value = '';
    }
  };

  // 🍔 ÜRÜNLER İÇİN RESİM YÜKLEME
  const urunResmiYukle = async (e: React.ChangeEvent<HTMLInputElement>, mod: 'yeni' | 'duzenle') => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    setUrunResimYukleniyor(true);
    try {
      const sikistirilmis = await resimKompres(file, urunResmiIcinAyarlar());
      const dosyaUzantisi = sikistirilmis.type === 'image/webp' ? 'webp' : 'jpg';
      const temizDosyaAdi = `urun-${Date.now()}.${dosyaUzantisi}`;

      const publicUrl = await storageUpload(temizDosyaAdi, sikistirilmis);
      const urunGorselUrl = `${publicUrl}?t=${Date.now()}`;

      if (mod === 'yeni') {
        setYeniUrun(prev => ({ ...prev, resim_url: urunGorselUrl }));
      } else if (mod === 'duzenle' && duzenlenenUrun) {
        if (duzenlenenUrun.resim_url) {
          await storageSil(duzenlenenUrun.resim_url);
        }
        setDuzenlenenUrun((prev: any) => ({ ...prev, resim_url: urunGorselUrl }));
      }
      gosterToast('Ürün resmi yüklendi!');
    } catch (error: any) {
      gosterToast('Resim yüklenemedi: ' + error.message, 'hata');
    } finally {
      setUrunResimYukleniyor(false);
    }
  };

  // 💾 GENEL AYARLARI KAYDETME
  const ayarKaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const saveRes = await fetch('/api/admin/ayarlar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ operation: 'upsert', restoran_id: restoranId, data: ayarlar }),
      });
      const saveResult = await saveRes.json();
      if (!saveResult.success) throw new Error(saveResult.error);
      gosterToast('Tüm değişiklikler başarıyla kaydedildi!');
    } catch (error: any) {
      gosterToast('Ayarlar kaydedilirken hata oluştu: ' + (error.message || 'Bilinmeyen hata'), 'hata');
    }
  };

  // 📁 KATEGORİ İŞLEMLERİ
  const kategoriEkle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!yeniKategoriAd.trim()) return;
    if (!restoranId) { gosterToast('Restoran bulunamadı.', 'hata'); return; }
    try {
      const yeniSira = kategoriler.length + 1;
      const res = await fetch('/api/admin/kategoriler', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restoran_id: restoranId, operation: 'insert', data: { ad: yeniKategoriAd.toUpperCase(), sira: yeniSira, restoran_id: restoranId } }),
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.error);
      setYeniKategoriAd('');
      veriGetir();
      gosterToast('Kategori başarıyla eklendi!');
    } catch (error: any) {
      gosterToast('Kategori eklenemedi: ' + (error.message || 'Bilinmeyen hata'), 'hata');
    }
  };

  const kategoriGuncelle = async (e: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!duzenlenenKategori.ad.trim()) return;
    try {
      const eskiKategori = kategoriler.find(k => k.id === duzenlenenKategori.id);
      const eskiAd = eskiKategori?.ad;
      const yeniAd = duzenlenenKategori.ad.toUpperCase();

      const katRes = await fetch('/api/admin/kategoriler', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          restoran_id: restoranId,
          operation: 'update',
          data: { id: duzenlenenKategori.id, ad: yeniAd, sira: parseInt(duzenlenenKategori.sira) || 0 },
        }),
      });
      const katResult = await katRes.json();
      if (!katResult.success) throw new Error(katResult.error);

      if (eskiAd && eskiAd !== yeniAd) {
        const urunRes = await fetch('/api/admin/urunler', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            restoran_id: restoranId,
            operation: 'updateByFilter',
            data: { katagori: yeniAd },
            filters: { katagori: eskiAd, restoran_id: restoranId },
          }),
        });
        const urunResult = await urunRes.json();
        if (!urunResult.success) throw new Error(urunResult.error);
      }

      const { data: guncelKatlar } = await supabase.from('kategoriler').select('*').eq('restoran_id', restoranId!).order('sira', { ascending: true }).order('id', { ascending: true });
      if (guncelKatlar) {
        const tamirItems = guncelKatlar.map((item, idx) => ({ id: item.id, sira: idx + 1 }));
        await fetch('/api/admin/kategoriler', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ restoran_id: restoranId, operation: 'bulkUpdate', items: tamirItems }),
        });
      }

      setDuzenlenenKategori(null);
      await veriGetir();
    } catch (error: any) {
      gosterToast('Kategori güncellenirken hata oluştu: ' + (error.message || 'Bilinmeyen hata'), 'hata');
    }
  };

  const kategoriSil = async (id: number) => {
    const kategori = kategoriler.find(k => k.id === id);
    if (!kategori) return;

    const kategoridekiUrunler = urunler.filter(u => u.katagori === kategori.ad);
    const mesaj = kategoridekiUrunler.length > 0
      ? `Bu kategoride ${kategoridekiUrunler.length} ürün var. Bu ürünler "DİĞER" kategorisine taşınacak. Silmek istediğinize emin misiniz?`
      : 'Bu kategoriyi silmek istediğinize emin misiniz?';

    if (!(await onayIste(mesaj))) return;

    try {
      if (kategoridekiUrunler.length > 0) {
        const digerVarMi = kategoriler.some(k => k.ad === 'DİĞER');
        if (!digerVarMi) {
          const maxSira = kategoriler.reduce((max, k) => Math.max(max, k.sira || 0), 0);
          await fetch('/api/admin/kategoriler', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              restoran_id: restoranId,
              operation: 'insert',
              data: { ad: 'DİĞER', sira: maxSira + 1, restoran_id: restoranId },
            }),
          });
        }

        const tasiPromises = kategoridekiUrunler.map(urun =>
          fetch('/api/admin/urunler', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              restoran_id: restoranId,
              operation: 'update',
              data: { id: urun.id, katagori: 'DİĞER', stokta: false },
            }),
          })
        );
        await Promise.all(tasiPromises);
      }

      const delRes = await fetch('/api/admin/kategoriler', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restoran_id: restoranId, operation: 'delete', data: { id } }),
      });
      const delResult = await delRes.json();
      if (!delResult.success) throw new Error(delResult.error);

      const { data: guncelKatlar } = await supabase.from('kategoriler').select('*').eq('restoran_id', restoranId!).order('sira', { ascending: true }).order('id', { ascending: true });
      if (guncelKatlar) {
        const tamirItems = guncelKatlar.map((item, idx) => ({ id: item.id, sira: idx + 1 }));
        await fetch('/api/admin/kategoriler', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ restoran_id: restoranId, operation: 'bulkUpdate', items: tamirItems }),
        });
      }

      veriGetir();
    } catch (error: any) {
      gosterToast('Kategori silinemedi: ' + (error.message || 'Bilinmeyen hata'), 'hata');
    }
  };

  // 🔄 KUSURSUZ ARDIŞIK SIRALAMA (MASS RE-INDEXING)
  const kategoriSiraDegistir = async (kat: any, yon: 'yukari' | 'asagi') => {
    const index = kategoriler.findIndex(k => k.id === kat.id);
    if (index === -1) return;

    const hedefIndex = yon === 'yukari' ? index - 1 : index + 1;
    if (hedefIndex < 0 || hedefIndex >= kategoriler.length) return;

    const yeniListe = [...kategoriler];
    const [tasinanEleman] = yeniListe.splice(index, 1);
    yeniListe.splice(hedefIndex, 0, tasinanEleman);

    try {
      // Listedeki tüm elemanları 1'den başlayarak sırayla veritabanında güncelliyoruz.
      const items = yeniListe.map((item, idx) => ({ id: item.id, sira: idx + 1 }));
      const res = await fetch('/api/admin/kategoriler', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restoran_id: restoranId, operation: 'bulkUpdate', items }),
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.error);
      await veriGetir();
    } catch (error: any) {
      gosterToast('Sıralama güncellenirken hata oluştu: ' + (error.message || 'Bilinmeyen hata'), 'hata');
    }
  };

  // 📦 ÜRÜN İŞLEMLERİ
  const urunEkle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!yeniUrun.ad || !yeniUrun.fiyat || !yeniUrun.katagori) {
      gosterToast('Lütfen Ad, Fiyat ve Kategori alanlarını doldurun.', 'uyari');
      return;
    }
    try {
      const ayniKategoridekiUrunler = urunler.filter(u => u.katagori === yeniUrun.katagori);
      const maxSira = ayniKategoridekiUrunler.reduce((max, u) => Math.max(max, u.sira || 0), 0);

      const res = await fetch('/api/admin/urunler', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          restoran_id: restoranId,
          operation: 'insert',
          data: {
            ad: yeniUrun.ad.toUpperCase(),
            fiyat: parseFloat(yeniUrun.fiyat),
            katagori: yeniUrun.katagori,
            resim_url: yeniUrun.resim_url,
            aciklama: yeniUrun.aciklama,
            sira: maxSira + 1,
            stokta: yeniUrun.stokta,
            restoran_id: restoranId,
          },
        }),
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.error);
      setYeniUrun({ ad: '', fiyat: '', katagori: '', resim_url: '', aciklama: '', sira: 0, stokta: true });
      veriGetir();
      gosterToast('Yeni ürün menüye eklendi!');
    } catch (error: any) {
      gosterToast('Ürün eklenirken hata oluştu: ' + (error.message || 'Bilinmeyen hata'), 'hata');
    }
  };

  const urunSil = async (id: number) => {
    if (!(await onayIste('Bu ürünü silmek istediğinize emin misiniz?'))) return;
    try {
      const silinecekUrun = urunler.find(u => u.id === id);
      if (silinecekUrun?.resim_url) {
        await storageSil(silinecekUrun.resim_url);
      }
      const delRes = await fetch('/api/admin/urunler', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restoran_id: restoranId, operation: 'delete', data: { id } }),
      });
      const delResult = await delRes.json();
      if (!delResult.success) throw new Error(delResult.error);
      veriGetir();
    } catch (error: any) {
      gosterToast('Ürün silinemedi: ' + (error.message || 'Bilinmeyen hata'), 'hata');
    }
  };

  const urunGuncelle = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const eskiUrun = urunler.find(u => u.id === duzenlenenUrun.id);
      const kategoriDegisti = eskiUrun && eskiUrun.katagori !== duzenlenenUrun.katagori;

      let guncelSira = parseInt(duzenlenenUrun.sira.toString()) || 0;
      if (kategoriDegisti) {
        const ayniKategoridekiUrunler = urunler.filter(u => u.katagori === duzenlenenUrun.katagori && u.id !== duzenlenenUrun.id);
        const maxSira = ayniKategoridekiUrunler.reduce((max, u) => Math.max(max, u.sira || 0), 0);
        guncelSira = maxSira + 1;
      }

      const res = await fetch('/api/admin/urunler', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          restoran_id: restoranId,
          operation: 'update',
          data: {
            id: duzenlenenUrun.id,
            ad: duzenlenenUrun.ad.toUpperCase(),
            fiyat: parseFloat(duzenlenenUrun.fiyat),
            katagori: duzenlenenUrun.katagori,
            resim_url: duzenlenenUrun.resim_url,
            aciklama: duzenlenenUrun.aciklama,
            sira: guncelSira,
            stokta: duzenlenenUrun.stokta,
          },
        }),
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.error);
      setDuzenlenenUrun(null);
      veriGetir();
      gosterToast('Ürün güncellendi!');
    } catch (error: any) {
      gosterToast('Ürün güncellenemedi: ' + (error.message || 'Bilinmeyen hata'), 'hata');
    }
  };

  const filtrelenmisUrunler = adminAktifKategori === 'HEPSİ' 
    ? urunler 
    : urunler.filter(u => u.katagori === adminAktifKategori);

  // 🔄 SIFIRLAMA FONKSİYONLARI
  const ayarlariSifirla = async () => {
    if (!(await onayIste('Tüm ayarlar sıfırlanacak! Devam etmek istiyor musunuz?'))) return;
    try {
      if (ayarlar.logo_url) {
        await storageSil(ayarlar.logo_url);
      }
      const dbRes = await fetch('/api/admin/ayarlar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          operation: 'upsert',
          restoran_id: restoranId,
          data: {
            restoran_adi: '',
            alt_baslik: '',
            hosgeldiniz_baslik: '',
            hosgeldiniz_metin: '',
            logo_url: '',
            website: '',
            instagram: '',
            facebook: '',
            location: '',
            adress: '',
            google_yorum_url: '',
            goster_website: true,
            goster_instagram: true,
            goster_facebook: true,
            goster_location: true,
            goster_adress: true,
            goster_google_yorum: true,
          },
        }),
      });
      const dbResult = await dbRes.json();
      if (!dbResult.success) throw new Error(dbResult.error);
      setAyarlar({
        restoran_adi: '',
        alt_baslik: '',
        hosgeldiniz_baslik: '',
        hosgeldiniz_metin: '',
        logo_url: '',
        website: '',
        instagram: '',
        facebook: '',
        location: '',
        adress: '',
        google_yorum_url: '',
        goster_website: true,
        goster_instagram: true,
        goster_facebook: true,
        goster_location: true,
        goster_adress: true,
        goster_google_yorum: true,
      });
      gosterToast('Ayarlar sıfırlandı!');
    } catch (error: any) {
      gosterToast('Sıfırlama hatası: ' + (error.message || 'Bilinmeyen hata'), 'hata');
    }
  };

  const kategorileriSifirla = async () => {
    if (!(await onayIste('TÜM kategoriler silinecek! Bu işlem geri alınamaz. Devam etmek istiyor musunuz?'))) return;
    try {
      const res = await fetch('/api/admin/kategoriler', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restoran_id: restoranId, operation: 'deleteByRestoran' }),
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.error);
      setKategoriler([]);
      gosterToast('Tüm kategoriler silindi!');
    } catch (error: any) {
      gosterToast('Sıfırlama hatası: ' + (error.message || 'Bilinmeyen hata'), 'hata');
    }
  };

  const urunleriSifirla = async () => {
    if (!(await onayIste('TÜM ürünler silinecek! Bu işlem geri alınamaz. Devam etmek istiyor musunuz?'))) return;
    try {
      for (const urun of urunler) {
        if (urun.resim_url) {
          await storageSil(urun.resim_url);
        }
      }
      const res = await fetch('/api/admin/urunler', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restoran_id: restoranId, operation: 'deleteByRestoran' }),
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.error);
      setUrunler([]);
      gosterToast('Tüm ürünler silindi!');
    } catch (error: any) {
      gosterToast('Sıfırlama hatası: ' + (error.message || 'Bilinmeyen hata'), 'hata');
    }
  };

  const kategoriUrunleriniSirala = async (kategoriAd: string) => {
    try {
      const kategoridekiUrunler = urunler
        .filter(u => u.katagori === kategoriAd)
        .sort((a, b) => (a.sira || 0) - (b.sira || 0));

      const items = kategoridekiUrunler.map((urun, idx) => ({ id: urun.id, sira: idx + 1 }));
      await fetch('/api/admin/urunler', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restoran_id: restoranId, operation: 'bulkUpdate', items }),
      });

      await veriGetir();
    } catch (error: any) {
      gosterToast('Sıralama güncellenirken hata oluştu: ' + (error.message || 'Bilinmeyen hata'), 'hata');
    }
  };

  const tumUrunleriSirala = async () => {
    try {
      const tumItems: { id: number; sira: number }[] = [];

      for (const kat of kategoriler) {
        const kategoridekiUrunler = urunler
          .filter(u => u.katagori === kat.ad)
          .sort((a, b) => (a.sira || 0) - (b.sira || 0));

        kategoridekiUrunler.forEach((urun, idx) => {
          tumItems.push({ id: urun.id, sira: idx + 1 });
        });
      }

      await fetch('/api/admin/urunler', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restoran_id: restoranId, operation: 'bulkUpdate', items: tumItems }),
      });

      await veriGetir();
      gosterToast('Tüm ürünler sıralandı!');
    } catch (error: any) {
      gosterToast('Sıralama güncellenirken hata oluştu: ' + (error.message || 'Bilinmeyen hata'), 'hata');
    }
  };

  if (yetkiliMi !== true) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 font-black text-xs text-slate-400 uppercase tracking-wider">
        Güvenli Alan Kontrol Ediliyor...
      </div>
    );
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center font-bold text-gray-500">{restoranAd} Admin Paneli Yükleniyor...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-100 p-4 sm:p-6 text-slate-800">
      
      {/* ÜST PANEL NAV */}
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-4 rounded-2xl shadow-sm mb-6 gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">⚙️</span>
          <h1 className="text-lg font-black uppercase text-slate-900">{restoranAd} Admin Paneli</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {anlasmaBitis && (() => {
            const kalanGun = Math.ceil((new Date(anlasmaBitis).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
            const bitisTarihi = new Date(anlasmaBitis).toLocaleDateString('tr-TR');
            if (kalanGun <= 0) {
              return (
                <span className="bg-red-100 text-red-700 border border-red-200 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                  🚫 Süre Doldu ({bitisTarihi})
                </span>
              );
            }
            if (kalanGun <= 30) {
              return (
                <span className="bg-orange-100 text-orange-700 border border-orange-200 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                  ⚠️ {kalanGun} Gün Kaldı ({bitisTarihi})
                </span>
              );
            }
            return (
              <span className="bg-green-100 text-green-700 border border-green-200 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                ✅ Bitiş: {bitisTarihi} ({kalanGun} gün)
              </span>
            );
          })()}

          <Link 
            href={`/${slug}`} 
            target="_blank" 
            className="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-1 shadow-sm"
          >
            🌐 Müşteri Ekranına Git
          </Link>

          <button
            onClick={async () => {
              await fetch('/api/auth/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug }) });
              router.push(`/${slug}/admin/login`);
            }}
            className="bg-red-500 hover:bg-red-600 text-white font-bold text-xs px-4 py-2 rounded-xl transition-all shadow-sm"
          >
            GÜVENLİ ÇIKIŞ
          </button>
        </div>
      </div>

      {anlasmaBitis && (() => {
        const kalanGun = Math.ceil((new Date(anlasmaBitis).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
        if (kalanGun <= 0) {
          return (
            <div className="max-w-7xl mx-auto bg-red-50 border border-red-200 rounded-2xl p-4 mb-6 flex items-center gap-3">
              <span className="text-2xl">🚫</span>
              <div>
                <p className="text-sm font-black text-red-700 uppercase">Anlaşma Süresi Dolmuş!</p>
                <p className="text-xs text-red-500 font-semibold mt-0.5">Menünüz şu anda müşterilere kapalıdır. Süper Admin ile iletişime geçin.</p>
              </div>
            </div>
          );
        }
        if (kalanGun <= 30) {
          return (
            <div className="max-w-7xl mx-auto bg-orange-50 border border-orange-200 rounded-2xl p-4 mb-6 flex items-center gap-3">
              <span className="text-2xl">⚠️</span>
              <div>
                <p className="text-sm font-black text-orange-700 uppercase">Anlaşma Uyarısı</p>
                <p className="text-xs text-orange-500 font-semibold mt-0.5">Anlaşma süreniz {kalanGun} gün sonra doluyor. ({new Date(anlasmaBitis).toLocaleDateString('tr-TR')})</p>
              </div>
            </div>
          );
        }
        return null;
      })()}

      {/* 🗂️ SEKME MENÜSÜ */}
      <div className="max-w-7xl mx-auto flex border-b border-slate-200 mb-6 bg-white rounded-xl shadow-sm overflow-hidden p-1 gap-1">
        <button
          type="button"
          onClick={() => setAktifSekme('ayarlar')}
          className={`flex-1 py-3 rounded-lg text-xs font-black uppercase tracking-wider transition-all ${
            aktifSekme === 'ayarlar' ? 'bg-slate-900 text-white shadow-md' : 'bg-white text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          ⚙️ Genel Ayarlar
        </button>
        <button
          type="button"
          onClick={() => setAktifSekme('kategoriler')}
          className={`flex-1 py-3 rounded-lg text-xs font-black uppercase tracking-wider transition-all ${
            aktifSekme === 'kategoriler' ? 'bg-slate-900 text-white shadow-md' : 'bg-white text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          📁 Kategori Yönetimi ({kategoriler.length})
        </button>
        <button
          type="button"
          onClick={() => setAktifSekme('urunler')}
          className={`flex-1 py-3 rounded-lg text-xs font-black uppercase tracking-wider transition-all ${
            aktifSekme === 'urunler' ? 'bg-slate-900 text-white shadow-md' : 'bg-white text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          🍔 Ürün Yönetimi ({urunler.length})
        </button>
      </div>

      {/* 📦 ANA İÇERİK SEKMELERI */}
      <div className="max-w-7xl mx-auto">
        
        {/* ================= 1. SEKME: GENEL AYARLAR ================= */}
        {aktifSekme === 'ayarlar' && (
          <div className="max-w-3xl mx-auto transition-all">
            <form onSubmit={ayarKaydet} className="bg-white p-6 rounded-2xl shadow-sm space-y-4">
              <h3 className="font-black text-sm uppercase border-b pb-2 flex items-center gap-2">📝 Genel ve Logo Ayarları</h3>
              
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Restoran Adı</label>
                <input type="text" value={ayarlar.restoran_adi || ''} onChange={e => setAyarlar({...ayarlar, restoran_adi: e.target.value})} className="w-full bg-slate-50 border p-2 rounded-xl text-sm font-semibold" />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Slogan / Alt Başlık</label>
                <input type="text" value={ayarlar.alt_baslik || ''} onChange={e => setAyarlar({...ayarlar, alt_baslik: e.target.value})} className="w-full bg-slate-50 border p-2 rounded-xl text-sm font-semibold" />
              </div>

              <div className="grid grid-cols-1 gap-2 border-t pt-2">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Hoşgeldiniz Başlığı</label>
                  <input type="text" value={ayarlar.hosgeldiniz_baslik || ''} onChange={e => setAyarlar({...ayarlar, hosgeldiniz_baslik: e.target.value})} className="w-full bg-slate-50 border p-2 rounded-xl text-sm font-semibold" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Hoşgeldiniz Metni</label>
                  <textarea value={ayarlar.hosgeldiniz_metin || ''} onChange={e => setAyarlar({...ayarlar, hosgeldiniz_metin: e.target.value})} className="w-full bg-slate-50 border p-2 rounded-xl text-sm h-16 font-semibold" />
                </div>
              </div>

              <div className="space-y-2 bg-slate-50 p-3 rounded-xl border">
                <label className="text-xs font-black text-slate-600 uppercase block">Restoran Logosu (Resim Seç)</label>
                {ayarlar.logo_url && ayarlar.logo_url.startsWith('http') && (
                  <div className="w-24 h-24 bg-white border-2 border-slate-200 rounded-2xl overflow-hidden mb-2 flex items-center justify-center shadow-sm">
                    <img src={ayarlar.logo_url} className="w-full h-full object-contain p-2" />
                  </div>
                )}
                <label className="flex flex-col items-center justify-center w-full h-20 border-2 border-dashed border-amber-300 rounded-xl bg-amber-50/50 hover:bg-amber-100/50 transition-all cursor-pointer group">
                  <span className="text-xl mb-1 group-hover:scale-110 transition-transform">{logoYukleniyor ? '⏳' : '📸'}</span>
                  <span className="text-[10px] font-bold text-amber-600 uppercase">{logoYukleniyor ? 'Yükleniyor...' : 'Logo Yükle'}</span>
                  <input type="file" accept="image/*" onChange={logoYukle} className="hidden" disabled={logoYukleniyor} />
                </label>
              </div>

              {/* SOSYAL MEDYA PANELİ */}
              <div className="border-t pt-2 space-y-3">
                <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-wider">🔗 Canlı mönü gösterim tercihleri</h4>
                
                <div className="space-y-1 bg-slate-50 p-2 rounded-xl border">
                  <div className="flex justify-between items-center">
                    <label className="text-[11px] font-black text-slate-600 uppercase">Web Sitesi</label>
                    <button 
                      type="button"
                      onClick={() => setAyarlar({...ayarlar, goster_website: !ayarlar.goster_website})}
                      className={`text-[9px] font-black px-2 py-0.5 rounded uppercase ${ayarlar.goster_website ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}
                    >
                      {ayarlar.goster_website ? 'AÇIK' : 'GİZLİ'}
                    </button>
                  </div>
                  <input type="text" value={ayarlar.website || ''} onChange={e => setAyarlar({...ayarlar, website: e.target.value})} className="w-full bg-white border p-1.5 rounded-lg text-xs" />
                </div>

                <div className="space-y-1 bg-slate-50 p-2 rounded-xl border">
                  <div className="flex justify-between items-center">
                    <label className="text-[11px] font-black text-slate-600 uppercase">Instagram</label>
                    <button 
                      type="button"
                      onClick={() => setAyarlar({...ayarlar, goster_instagram: !ayarlar.goster_instagram})}
                      className={`text-[9px] font-black px-2 py-0.5 rounded uppercase ${ayarlar.goster_instagram ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}
                    >
                      {ayarlar.goster_instagram ? 'AÇIK' : 'GİZLİ'}
                    </button>
                  </div>
                  <input type="text" value={ayarlar.instagram || ''} onChange={e => setAyarlar({...ayarlar, instagram: e.target.value})} className="w-full bg-white border p-1.5 rounded-lg text-xs" />
                </div>

                <div className="space-y-1 bg-slate-50 p-2 rounded-xl border">
                  <div className="flex justify-between items-center">
                    <label className="text-[11px] font-black text-slate-600 uppercase">Facebook</label>
                    <button 
                      type="button"
                      onClick={() => setAyarlar({...ayarlar, goster_facebook: !ayarlar.goster_facebook})}
                      className={`text-[9px] font-black px-2 py-0.5 rounded uppercase ${ayarlar.goster_facebook ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}
                    >
                      {ayarlar.goster_facebook ? 'AÇIK' : 'GİZLİ'}
                    </button>
                  </div>
                  <input type="text" value={ayarlar.facebook || ''} onChange={e => setAyarlar({...ayarlar, facebook: e.target.value})} className="w-full bg-white border p-1.5 rounded-lg text-xs" />
                </div>

                <div className="space-y-1 bg-slate-50 p-2 rounded-xl border">
                  <div className="flex justify-between items-center">
                    <label className="text-[11px] font-black text-slate-600 uppercase">Harita Konum Linki</label>
                    <button 
                      type="button"
                      onClick={() => setAyarlar({...ayarlar, goster_location: !ayarlar.goster_location})}
                      className={`text-[9px] font-black px-2 py-0.5 rounded uppercase ${ayarlar.goster_location ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}
                    >
                      {ayarlar.goster_location ? 'AÇIK' : 'GİZLİ'}
                    </button>
                  </div>
                  <input type="text" value={ayarlar.location || ''} onChange={e => setAyarlar({...ayarlar, location: e.target.value})} className="w-full bg-white border p-1.5 rounded-lg text-xs" />
                </div>

                <div className="space-y-1 bg-slate-50 p-2 rounded-xl border">
                  <div className="flex justify-between items-center">
                    <label className="text-[11px] font-black text-slate-600 uppercase">Google Yorumlar Linki</label>
                    <button 
                      type="button"
                      onClick={() => setAyarlar({...ayarlar, goster_google_yorum: !ayarlar.goster_google_yorum})}
                      className={`text-[9px] font-black px-2 py-0.5 rounded uppercase ${ayarlar.goster_google_yorum ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}
                    >
                      {ayarlar.goster_google_yorum ? 'AÇIK' : 'GİZLİ'}
                    </button>
                  </div>
                  <input type="text" value={ayarlar.google_yorum_url || ''} onChange={e => setAyarlar({...ayarlar, google_yorum_url: e.target.value})} className="w-full bg-white border p-1.5 rounded-lg text-xs" placeholder="Google Yorum sayfası URL'si" />
                </div>

                <div className="space-y-1 bg-slate-50 p-2 rounded-xl border">
                  <div className="flex justify-between items-center">
                    <label className="text-[11px] font-black text-slate-600 uppercase">Açık Adres Metni</label>
                    <button 
                      type="button"
                      onClick={() => setAyarlar({...ayarlar, goster_adress: !ayarlar.goster_adress})}
                      className={`text-[9px] font-black px-2 py-0.5 rounded uppercase ${ayarlar.goster_adress ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}
                    >
                      {ayarlar.goster_adress ? 'AÇIK' : 'GİZLİ'}
                    </button>
                  </div>
                  <input type="text" value={ayarlar.adress || ''} onChange={e => setAyarlar({...ayarlar, adress: e.target.value})} className="w-full bg-white border p-1.5 rounded-lg text-xs font-semibold" />
                </div>
              </div>

              <div className="flex gap-2">
                <button type="submit" className="flex-1 bg-slate-900 text-white text-xs font-bold py-3 rounded-xl hover:bg-slate-800 transition-all uppercase tracking-wide">
                  DEĞİŞİKLİKLERİ KAYDET
                </button>
                <button type="button" onClick={ayarlariSifirla} className="bg-red-500 text-white text-xs font-bold py-3 px-4 rounded-xl hover:bg-red-600 transition-all uppercase tracking-wide">
                  🔄 SIFIRLA
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ================= 2. SEKME: KATEGORİ YÖNETİMİ ================= */}
        {aktifSekme === 'kategoriler' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 transition-all">
            {/* Kategori Ekleme Formu */}
            <div className="md:col-span-1 bg-white p-6 rounded-2xl shadow-sm h-fit space-y-4">
              <h3 className="font-black text-sm uppercase border-b pb-2 flex items-center gap-2">➕ Yeni Kategori</h3>
              <form onSubmit={kategoriEkle} className="flex gap-2">
                <input 
                  type="text" 
                  placeholder="YENİ KATEGORİ ADI" 
                  value={yeniKategoriAd}
                  onChange={e => setYeniKategoriAd(e.target.value)}
                  className="flex-1 bg-slate-50 border p-2 rounded-xl text-sm font-bold uppercase placeholder:text-slate-300 focus:outline-amber-500"
                />
                <button type="submit" className="bg-amber-500 text-white font-bold text-base px-5 rounded-xl hover:bg-amber-600 transition-all">+</button>
              </form>
            </div>

            {/* Kategori Listesi */}
            <div className="md:col-span-2 bg-white p-6 rounded-2xl shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b pb-2">
                <h3 className="font-black text-sm uppercase flex items-center gap-2">📁 Mevcut Kategoriler ({kategoriler.length})</h3>
                {kategoriler.length > 0 && (
                  <button type="button" onClick={kategorileriSifirla} className="bg-red-500 text-white text-[10px] font-bold py-1.5 px-3 rounded-lg hover:bg-red-600 transition-all uppercase">
                    🔄 TÜMÜNÜ SIFIRLA
                  </button>
                )}
              </div>
              <div className="divide-y overflow-y-auto pr-1 space-y-2">
                {kategoriler.length === 0 ? (
                  <p className="text-xs text-slate-400 font-bold py-4">Henüz kategori eklenmemiş.</p>
                ) : (
                  kategoriler.map((kat) => {
                    const isEditing = duzenlenenKategori && duzenlenenKategori.id === kat.id;

                    return (
                      <div key={kat.id} className="py-2">
                        {isEditing ? (
                          /* 📝 SATIR İÇİ INPUT FORMU */
                          <form onSubmit={kategoriGuncelle} className="flex flex-col sm:flex-row items-center gap-2 bg-amber-50/60 p-3 rounded-xl border border-amber-200 transition-all">
                            <input 
                              type="text" 
                              value={duzenlenenKategori.ad} 
                              onChange={e => setDuzenlenenKategori({...duzenlenenKategori, ad: e.target.value})}
                              className="w-full sm:flex-1 bg-white border p-2 rounded-xl text-xs font-black uppercase text-slate-800 focus:outline-amber-500"
                            />
                            <div className="flex items-center gap-1 shrink-0 w-full sm:w-auto justify-end">
                              <label className="text-[10px] font-bold text-slate-400 uppercase mr-1">Sıra:</label>
                              <input 
                                type="number" 
                                value={duzenlenenKategori.sira || 0} 
                                onChange={e => setDuzenlenenKategori({...duzenlenenKategori, sira: e.target.value})}
                                className="w-16 bg-white border p-2 rounded-xl text-xs font-bold text-center focus:outline-amber-500"
                              />
                            </div>
                            <div className="flex gap-1 w-full sm:w-auto">
                              <button type="submit" className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold text-xs px-3 py-2 rounded-lg transition-all">Kaydet</button>
                              <button type="button" onClick={() => setDuzenlenenKategori(null)} className="flex-1 bg-slate-200 hover:bg-slate-300 text-slate-600 font-bold text-xs px-3 py-2 rounded-lg transition-all">İptal</button>
                            </div>
                          </form>
                        ) : (
                          /* 👁️ NORMAL GÖRÜNÜM */
                          <div className="flex justify-between items-center bg-slate-50 p-3 rounded-xl hover:bg-slate-100/80 transition-all border border-slate-100">
                            <div className="flex items-center gap-4">
                              {/* 🔼🔽 KİTLESEL YENİDEN SIRALAMA OKLARI */}
                              <div className="flex flex-col gap-0.5 shrink-0 bg-white border rounded-lg p-1 shadow-sm">
                                <button 
                                  type="button" 
                                  onClick={() => kategoriSiraDegistir(kat, 'yukari')}
                                  className="text-slate-500 hover:text-amber-600 transition-colors text-xs p-0.5 leading-none"
                                  title="Yukarı Taşı"
                                >
                                  🔼
                                </button>
                                <button 
                                  type="button" 
                                  onClick={() => kategoriSiraDegistir(kat, 'asagi')}
                                  className="text-slate-500 hover:text-amber-600 transition-colors text-xs p-0.5 leading-none"
                                  title="Aşağı Taşı"
                                >
                                  🔽
                                </button>
                              </div>

                              <div className="flex flex-col">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-black uppercase text-slate-800 tracking-tight">{kat.ad}</span>
                                  <span className="text-[9px] font-bold text-slate-400 bg-slate-200/60 px-1.5 py-0.5 rounded">
                                    {urunler.filter(u => u.katagori === kat.ad).length} ürün
                                  </span>
                                </div>
                                <span className="text-[10px] text-slate-400 font-bold bg-white px-1.5 py-0.5 rounded border border-slate-200/60 w-fit mt-0.5">Sıra: {kat.sira}</span>
                              </div>
                            </div>

                            <div className="flex gap-3 shrink-0">
                              <button 
                                type="button" 
                                onClick={() => kategoriUrunleriniSirala(kat.ad)}
                                className="text-blue-500 hover:text-blue-700 text-[10px] font-bold transition-all"
                                title="Kategorideki ürünleri sırala"
                              >
                                Sırala
                              </button>
                              <button 
                                type="button" 
                                onClick={() => setDuzenlenenKategori(kat)} 
                                className="text-amber-600 hover:text-amber-700 text-xs font-bold transition-all"
                              >
                                Düzenle
                              </button>
                              <button 
                                type="button" 
                                onClick={() => kategoriSil(kat.id)} 
                                className="text-red-500 hover:text-red-700 text-xs font-bold transition-all"
                              >
                                Sil
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= 3. SEKME: ÜRÜN YÖNETİMİ ================= */}
        {aktifSekme === 'urunler' && (
          <div className="space-y-6 transition-all">
            
            {/* Kategori Filtre Butonları */}
            <div className="bg-white p-4 rounded-2xl shadow-sm flex gap-2 overflow-x-auto min-h-[64px] items-center scrollbar-none">
              <button 
                onClick={() => setAdminAktifKategori('HEPSİ')}
                className={`px-4 py-1.5 rounded-xl font-bold text-xs uppercase tracking-wide transition-all shrink-0 ${adminAktifKategori === 'HEPSİ' ? 'bg-amber-500 text-white shadow-sm' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}
              >
                HEPSİ
              </button>
              {kategoriler.map((kat) => (
                <button
                  key={kat.id}
                  type="button"
                  onClick={() => setAdminAktifKategori(kat.ad)}
                  className={`px-4 py-1.5 rounded-xl font-bold text-xs uppercase tracking-wide transition-all shrink-0 ${adminAktifKategori === kat.ad ? 'bg-amber-500 text-white shadow-sm' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}
                >
                  {kat.ad}
                </button>
              ))}
            </div>

            {/* Ürün Listesi */}
            <div className="space-y-3">
              <div className="flex items-center justify-between px-2">
                <h3 className="font-black text-sm uppercase text-slate-500 tracking-wider">📦 Menü Ürünleri ({filtrelenmisUrunler.length})</h3>
                <div className="flex gap-2">
                  {urunler.length > 0 && (
                    <button type="button" onClick={tumUrunleriSirala} className="bg-blue-500 text-white text-[10px] font-bold py-1.5 px-3 rounded-lg hover:bg-blue-600 transition-all uppercase">
                      🔄 TÜMÜNÜ SIRALA
                    </button>
                  )}
                  {urunler.length > 0 && (
                    <button type="button" onClick={urunleriSifirla} className="bg-red-500 text-white text-[10px] font-bold py-1.5 px-3 rounded-lg hover:bg-red-600 transition-all uppercase">
                      🗑️ TÜMÜNÜ SİL
                    </button>
                  )}
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filtrelenmisUrunler.map((urun) => (
                  <div 
                    key={urun.id}
                    onClick={() => setSeciliDetayUrun(urun)}
                    className="bg-white p-4 rounded-2xl shadow-sm border border-transparent hover:border-amber-300 transition-all flex items-center justify-between cursor-pointer"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 bg-slate-50 rounded-xl overflow-hidden border shrink-0 flex items-center justify-center text-xl">
                        {urun.resim_url ? <img src={urun.resim_url} className="w-full h-full object-cover" /> : '🍽️'}
                      </div>
                      <div>
                        <h4 className="font-black text-sm uppercase text-slate-900">{urun.ad}</h4>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs text-amber-600 font-bold">{urun.fiyat} TL</span>
                          <span className="bg-slate-100 text-slate-500 font-black text-[9px] px-1.5 py-0.5 rounded uppercase">{urun.katagori}</span>
                          
                          {urun.stokta === false ? (
                            <span className="bg-red-100 text-red-600 font-black text-[9px] px-2 py-0.5 rounded uppercase border border-red-200 tracking-wide animate-pulse">
                              🚨 STOKTA YOK
                            </span>
                          ) : (
                            <span className="bg-green-100 text-green-700 font-black text-[9px] px-2 py-0.5 rounded uppercase">
                              Stokta Var
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button type="button" onClick={() => setDuzenlenenUrun(urun)} className="bg-amber-50 text-amber-700 font-bold text-xs px-3 py-1.5 rounded-lg border border-amber-200 hover:bg-amber-100 transition-all">Düzenle</button>
                      <button type="button" onClick={() => urunSil(urun.id)} className="bg-red-50 text-red-600 font-bold text-xs px-3 py-1.5 rounded-lg border border-red-100 hover:bg-red-100 transition-all">Sil</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* YENİ ÜRÜN EKLEME FORMU */}
            <form onSubmit={urunEkle} className="bg-white p-6 rounded-2xl shadow-sm space-y-4">
              <h3 className="font-black text-sm uppercase border-b pb-2">➕ Yeni Ürün Ekleme Paneli</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Ürün Adı *</label>
                  <input type="text" value={yeniUrun.ad} onChange={e => setYeniUrun({...yeniUrun, ad: e.target.value})} className="w-full bg-slate-50 border p-2 rounded-xl text-sm font-semibold focus:outline-amber-500" placeholder="Örn: ADANA KEBAP" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Fiyat * (TL)</label>
                  <input type="number" step="0.01" value={yeniUrun.fiyat} onChange={e => setYeniUrun({...yeniUrun, fiyat: e.target.value})} className="w-full bg-slate-50 border p-2 rounded-xl text-sm font-semibold focus:outline-amber-500" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Kategori Seçimi *</label>
                  <select value={yeniUrun.katagori} onChange={e => setYeniUrun({...yeniUrun, katagori: e.target.value})} className="w-full bg-slate-50 border p-2 rounded-xl text-sm font-bold text-slate-700 focus:outline-amber-500">
                    <option value="">KATEGORİ SEÇİNİZ</option>
                    {kategoriler.map(k => <option key={k.id} value={k.ad}>{k.ad}</option>)}
                  </select>
                </div>
                
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase block">Ürün Görseli</label>
                  {yeniUrun.resim_url ? (
                    <div className="relative w-full h-20 border-2 border-green-300 rounded-xl bg-green-50 overflow-hidden">
                      <img src={yeniUrun.resim_url} className="w-full h-full object-cover" alt="Önizleme" />
                      <button type="button" onClick={() => setYeniUrun(prev => ({ ...prev, resim_url: '' }))} className="absolute top-1 right-1 bg-red-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-md hover:bg-red-600">✕ Kaldır</button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center w-full h-20 border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 hover:bg-slate-100 transition-all cursor-pointer group">
                      <span className="text-xl mb-1 group-hover:scale-110 transition-transform">{urunResimYukleniyor ? '⏳' : '🖼️'}</span>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">{urunResimYukleniyor ? 'Yükleniyor...' : 'Görsel Seç'}</span>
                      <input type="file" accept="image/*" onChange={(e) => urunResmiYukle(e, 'yeni')} className="hidden" disabled={urunResimYukleniyor} />
                    </label>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-4">
                  <input 
                    type="checkbox" 
                    id="yeniUrunStokta"
                    checked={yeniUrun.stokta} 
                    onChange={e => setYeniUrun({...yeniUrun, stokta: e.target.checked})} 
                    className="w-4 h-4 text-amber-500 border-slate-300 rounded cursor-pointer accent-amber-500" 
                  />
                  <label htmlFor="yeniUrunStokta" className="text-xs font-black text-slate-700 uppercase cursor-pointer select-none">Ürün Stokta Var</label>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Ürün Açıklaması</label>
                <textarea value={yeniUrun.aciklama} onChange={e => setYeniUrun({...yeniUrun, aciklama: e.target.value})} className="w-full bg-slate-50 border p-2 rounded-xl text-sm h-20 font-semibold focus:outline-amber-500" />
              </div>

              <button type="submit" className="w-full bg-amber-500 hover:bg-amber-600 text-white font-black text-xs py-3 rounded-xl shadow-sm transition-all uppercase tracking-wider">
                YENİ ÜRÜNÜ MENÜYE EKLE
              </button>
            </form>

          </div>
        )}

      </div>

      {/* ================= MODALLAR ================= */}

      {/* MODAL - ÜRÜN DÜZENLEME */}
      {duzenlenenUrun && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <form onSubmit={urunGuncelle} className="bg-white w-full max-w-lg rounded-3xl p-6 shadow-2xl space-y-4 relative">
            <h3 className="text-lg font-black text-slate-900 uppercase border-b pb-2">✏️ Ürünü Düzenle</h3>
            
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase">Ürün Adı</label>
              <input type="text" value={duzenlenenUrun.ad} onChange={e => setDuzenlenenUrun({...duzenlenenUrun, ad: e.target.value})} className="w-full bg-slate-50 border p-2 rounded-xl text-sm font-bold" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Fiyat (TL)</label>
                <input type="number" step="0.01" value={duzenlenenUrun.fiyat} onChange={e => setDuzenlenenUrun({...duzenlenenUrun, fiyat: e.target.value})} className="w-full bg-slate-50 border p-2 rounded-xl text-sm font-bold" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Kategori</label>
                <select value={duzenlenenUrun.katagori} onChange={e => setDuzenlenenUrun({...duzenlenenUrun, katagori: e.target.value})} className="w-full bg-slate-50 border p-2 rounded-xl text-sm font-bold text-slate-700">
                  {kategoriler.map(k => <option key={k.id} value={k.ad}>{k.ad}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Sıralama No</label>
                <input type="number" value={duzenlenenUrun.sira || 0} onChange={e => setDuzenlenenUrun({...duzenlenenUrun, sira: parseInt(e.target.value) || 0})} className="w-full bg-slate-50 border p-2 rounded-xl text-sm font-bold" />
              </div>
            </div>

            <div className="space-y-1 bg-slate-50 p-3 rounded-xl border">
              <label className="text-xs font-bold text-slate-500 uppercase block mb-2">Ürün Görselini Değiştir</label>
              {duzenlenenUrun.resim_url && (
                <div className="w-full h-32 bg-white border rounded-xl overflow-hidden mb-2 flex items-center justify-center">
                  <img src={duzenlenenUrun.resim_url} className="w-full h-full object-cover" />
                </div>
              )}
              <label className="flex flex-col items-center justify-center w-full h-16 border-2 border-dashed border-slate-300 rounded-xl bg-white hover:bg-slate-100 transition-all cursor-pointer group">
                <span className="text-lg mb-0.5 group-hover:scale-110 transition-transform">🔄</span>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Yeni Görsel Seç</span>
                <input type="file" accept="image/*" onChange={(e) => urunResmiYukle(e, 'duzenle')} className="hidden" />
              </label>
            </div>

            <div className="space-y-1 flex items-center gap-2 py-2">
              <input 
                type="checkbox" 
                id="duzenleUrunStokta"
                checked={duzenlenenUrun.stokta ?? false} 
                onChange={e => setDuzenlenenUrun({...duzenlenenUrun, stokta: e.target.checked})} 
                className="w-4 h-4 text-amber-500 border-slate-300 rounded cursor-pointer accent-amber-500" 
              />
              <label htmlFor="duzenleUrunStokta" className="text-xs font-black text-slate-700 uppercase cursor-pointer select-none">Ürün Stokta Var (Müşteriye Göster)</label>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase">Açıklama</label>
              <textarea value={duzenlenenUrun.aciklama || ''} onChange={e => setDuzenlenenUrun({...duzenlenenUrun, aciklama: e.target.value})} className="w-full bg-slate-50 border p-2 rounded-xl text-sm h-20" />
            </div>

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setDuzenlenenUrun(null)} className="flex-1 bg-slate-100 text-slate-600 font-bold text-xs py-3 rounded-xl">İPTAL</button>
              <button type="submit" className="flex-1 bg-amber-500 text-white font-bold text-xs py-3 rounded-xl">DEĞİŞİKLİKLERİ KAYDET</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL - ÜRÜN DETAY GÖSTERİMİ */}
      {seciliDetayUrun && !duzenlenenUrun && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50" onClick={() => setSeciliDetayUrun(null)}>
          <div className="bg-white w-full max-w-md rounded-3xl overflow-hidden shadow-2xl relative" onClick={e => e.stopPropagation()}>
            <button type="button" onClick={() => setSeciliDetayUrun(null)} className="absolute top-3 right-3 bg-black/50 text-white w-8 h-8 rounded-full flex items-center justify-center text-sm font-black z-10">✕</button>
            <div className="w-full h-64 bg-slate-100 relative">
              {seciliDetayUrun.resim_url ? <img src={seciliDetayUrun.resim_url} alt={seciliDetayUrun.ad} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-5xl">🍽️</div>}
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-2">
                <span className="bg-amber-100 text-amber-800 font-black text-[10px] px-2.5 py-1 rounded-lg uppercase">{seciliDetayUrun.katagori}</span>
                <span className={`font-black text-[10px] px-2.5 py-1 rounded-lg uppercase ${seciliDetayUrun.stokta !== false ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                  {seciliDetayUrun.stokta !== false ? 'Stokta Var' : 'Stokta Yok'}
                </span>
              </div>
              <h3 className="text-xl font-black text-slate-900 uppercase pt-1">{seciliDetayUrun.ad}</h3>
              {seciliDetayUrun.aciklama && <p className="text-xs text-slate-500 font-semibold bg-slate-50 p-3 rounded-xl border">{seciliDetayUrun.aciklama}</p>}
              <div className="flex items-center justify-between pt-2 border-t">
                <span className="text-xs font-bold text-slate-400 uppercase">Fiyat</span>
                <span className="text-2xl font-black text-amber-600">{seciliDetayUrun.fiyat} TL</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 🔔 TOAST BİLDİRİM */}
      {/* ❓ ONAY MODALİ */}
      {onayModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[9999] animate-fade-in-up">
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-sm w-full mx-4 space-y-4 border">
            <div className="text-center space-y-2">
              <span className="text-3xl">⚠️</span>
              <p className="text-sm font-bold text-slate-800">{onayModal.mesaj}</p>
            </div>
            <div className="flex gap-3">
              <button onClick={onayModal.iptal} className="flex-1 bg-slate-100 text-slate-600 font-bold text-xs py-3 rounded-xl hover:bg-slate-200 transition-all">
                İPTAL
              </button>
              <button onClick={onayModal.onay} className="flex-1 bg-red-500 text-white font-bold text-xs py-3 rounded-xl hover:bg-red-600 transition-all">
                EVET, SİL
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[9999] animate-fade-in-up" onClick={() => setToast(null)}>
          <div className={`flex flex-col items-center gap-3 px-8 py-6 rounded-3xl shadow-2xl border max-w-sm mx-4 ${
            toast.tur === 'basari' ? 'bg-green-50 border-green-200 text-green-800' :
            toast.tur === 'hata' ? 'bg-red-50 border-red-200 text-red-800' :
            'bg-amber-50 border-amber-200 text-amber-800'
          }`} onClick={e => e.stopPropagation()}>
            <span className="text-4xl">
              {toast.tur === 'basari' ? '✅' : toast.tur === 'hata' ? '❌' : '⚠️'}
            </span>
            <span className="text-sm font-black text-center leading-relaxed">{toast.mesaj}</span>
            <button onClick={() => setToast(null)} className={`mt-2 text-xs font-bold px-6 py-2 rounded-xl transition-all ${
              toast.tur === 'basari' ? 'bg-green-500 text-white hover:bg-green-600' :
              toast.tur === 'hata' ? 'bg-red-500 text-white hover:bg-red-600' :
              'bg-amber-500 text-white hover:bg-amber-600'
            }`}>TAMAM</button>
          </div>
        </div>
      )}

    </div>
  );
}