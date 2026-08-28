'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { DIZAYNLAR, DizaynTuru } from '@/lib/dizayn';

async function storageSil(url: string | null): Promise<void> {
  if (!url) return;
  await fetch('/api/admin/storage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ operation: 'delete', url }),
  });
}

type Restoran = {
  id: string;
  ad: string;
  slug: string;
  sifre: string;
  logo_url: string | null;
  alt_baslik: string | null;
  aktif: boolean;
  vitrin: boolean;
  dizayn: DizaynTuru | null;
  anlasma_baslangic: string | null;
  anlasma_bitis: string | null;
  iletisim_adi: string | null;
  iletisim_email: string | null;
  iletisim_telefon: string | null;
  created_at: string;
};

type YeniRestoran = {
  ad: string;
  slug: string;
  sifre: string;
  dizayn: DizaynTuru;
  anlasma_baslangic: string;
  anlasma_bitis: string;
  iletisim_adi: string;
  iletisim_email: string;
  iletisim_telefon: string;
};

const anlasmaKontrol = (tarih: string | null): { kalanGun: number; durum: string; renk: string } => {
  if (!tarih) return { kalanGun: -1, durum: 'Tarihsiz', renk: 'text-neutral-500' };
  const bitis = new Date(tarih);
  const simdi = new Date();
  const kalanMs = bitis.getTime() - simdi.getTime();
  const kalanGun = Math.ceil(kalanMs / (1000 * 60 * 60 * 24));

  if (kalanGun < 0) return { kalanGun, durum: 'Süresi DOLMUŞ', renk: 'text-red-400' };
  if (kalanGun <= 7) return { kalanGun, durum: `${kalanGun} gün kaldı`, renk: 'text-orange-400' };
  if (kalanGun <= 30) return { kalanGun, durum: `${kalanGun} gün kaldı`, renk: 'text-yellow-400' };
  return { kalanGun, durum: `${kalanGun} gün kaldı`, renk: 'text-green-400' };
};

export default function SuperAdminPanel() {
  const router = useRouter();
  const [yetkiliMi, setYetkiliMi] = useState<boolean | null>(null);
  const [restoranlar, setRestoranlar] = useState<Restoran[]>([]);
  const [loading, setLoading] = useState(true);

  const [yeniForm, setYeniForm] = useState<YeniRestoran>({ ad: '', slug: '', sifre: '123', dizayn: 'siyah', anlasma_baslangic: '', anlasma_bitis: '', iletisim_adi: '', iletisim_email: '', iletisim_telefon: '' });
  const [duzenlenen, setDuzenlenen] = useState<Restoran | null>(null);

  const [silinecekRestoran, setSilinecekRestoran] = useState<Restoran | null>(null);
  const [kopyalanacakKaynak, setKopyalanacakKaynak] = useState<Restoran | null>(null);
  const [kopyalanacakHedef, setKopyalanacakHedef] = useState<Restoran | null>(null);
  const [kopyalaniyor, setKopyalaniyor] = useState(false);
  const [onizlemeDizayn, setOnizlemeDizayn] = useState<DizaynTuru | null>(null);

  const [qrGoster, setQrGoster] = useState<Restoran | null>(null);
  const [emailGonderiyor, setEmailGonderiyor] = useState(false);
  const [emailAdres, setEmailAdres] = useState('');

  const [temizlikGoster, setTemizlikGoster] = useState(false);
  const [kullanilmayanDosya, setKullanilmayanDosya] = useState(0);
  const [temizlikYapiliyor, setTemizlikYapiliyor] = useState(false);
  const [temizlikSonucu, setTemizlikSonucu] = useState<any>(null);

  // 🔔 TOAST
  const [toast, setToast] = useState<{ mesaj: string; tur: 'basari' | 'hata' | 'uyari' } | null>(null);
  const gosterToast = useCallback((mesaj: string, tur: 'basari' | 'hata' | 'uyari' = 'basari') => {
    setToast({ mesaj, tur });
    setTimeout(() => setToast(null), 3000);
  }, []);

  useEffect(() => {
    const oturumKontrol = async () => {
      try {
        const res = await fetch('/api/superadmin/check');
        if (!res.ok) {
          window.location.href = '/admin/login';
          return;
        }
        const data = await res.json();
        if (data.success) {
          setYetkiliMi(true);
          restoranlariGetir();
        } else {
          window.location.href = '/admin/login';
        }
      } catch {
        window.location.href = '/admin/login';
      }
    };

    oturumKontrol();
  }, []);

  const restoranlariGetir = async () => {
    setLoading(true);
    const { data: restoranData, error } = await supabase
      .from('restoranlar')
      .select('*')
      .order('created_at', { ascending: true });

    if (error) {
      setRestoranlar([]);
      setLoading(false);
      return;
    }

    if (restoranData && restoranData.length > 0) {
      const restoranIdleri = restoranData.map(r => r.id);
      const { data: ayarlarData } = await supabase
        .from('ayarlar')
        .select('restoran_id, logo_url')
        .in('restoran_id', restoranIdleri);

      const logoMap = new Map<string, string>();
      if (ayarlarData) {
        ayarlarData.forEach(a => {
          if (a.logo_url) logoMap.set(a.restoran_id, a.logo_url);
        });
      }

      const birlestirilmis = restoranData.map(r => ({
        ...r,
        dizayn: r.dizayn || 'siyah',
        logo_url: logoMap.get(r.id) || r.logo_url || null,
      }));
      setRestoranlar(birlestirilmis);
    } else {
      setRestoranlar(restoranData || []);
    }
    setLoading(false);
  };

  const slugUret = (ad: string): string => {
    return ad
      .toLowerCase()
      .replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's')
      .replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ç/g, 'c')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  };

  const svgToBase64Png = (): Promise<string> => {
    return new Promise((resolve) => {
      const svg = document.querySelector('#qr-code-svg svg');
      if (!svg) { resolve(''); return; }
      const svgData = new XMLSerializer().serializeToString(svg);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0);
        }
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
    });
  };

  const emailGonder = async () => {
    if (!emailAdres.trim() || !qrGoster) return;
    setEmailGonderiyor(true);
    try {
      const qrBase64 = await svgToBase64Png();
      const res = await fetch('/api/email/gonder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: emailAdres.trim(),
          restoranAd: qrGoster.ad,
          slug: qrGoster.slug,
          qrBase64,
        }),
      });
      const data = await res.json();
      if (data.success) {
        gosterToast('Email QR kod ile birlikte gönderildi!');
        setEmailAdres('');
        setQrGoster(null);
      } else {
        gosterToast('Email gönderilemedi: ' + (data.error || 'Bilinmeyen hata'), 'hata');
      }
    } catch {
      gosterToast('Email gönderilirken bir hata oluştu', 'hata');
    } finally {
      setEmailGonderiyor(false);
    }
  };

  const restoranEkle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!yeniForm.ad.trim() || !yeniForm.slug.trim() || !yeniForm.sifre.trim()) {
      gosterToast('Ad, slug ve şifre zorunludur.', 'uyari');
      return;
    }
    if (yeniForm.sifre.trim().length < 6) {
      gosterToast('Şifre en az 6 karakter olmalıdır.', 'uyari');
      return;
    }
    try {
      const insertData: any = {
        ad: yeniForm.ad.trim(),
        slug: yeniForm.slug.trim(),
        sifre: yeniForm.sifre.trim(),
        dizayn: yeniForm.dizayn,
        aktif: true,
      };
      if (yeniForm.anlasma_baslangic) insertData.anlasma_baslangic = new Date(yeniForm.anlasma_baslangic).toISOString();
      if (yeniForm.anlasma_bitis) insertData.anlasma_bitis = new Date(yeniForm.anlasma_bitis).toISOString();
      if (yeniForm.iletisim_adi.trim()) insertData.iletisim_adi = yeniForm.iletisim_adi.trim();
      if (yeniForm.iletisim_email.trim()) insertData.iletisim_email = yeniForm.iletisim_email.trim();
      if (yeniForm.iletisim_telefon.trim()) insertData.iletisim_telefon = yeniForm.iletisim_telefon.trim();

      const res = await fetch('/api/superadmin/restoranlar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ operation: 'insert', data: insertData }),
      });
      const result = await res.json();
      if (!result.success) {
        if (result.error?.includes('duplicate')) {
          gosterToast('Bu slug zaten kullanılıyor!', 'uyari');
        } else {
          throw new Error(result.error);
        }
        return;
      }
      setYeniForm({ ad: '', slug: '', sifre: '123', dizayn: 'siyah', anlasma_baslangic: '', anlasma_bitis: '', iletisim_adi: '', iletisim_email: '', iletisim_telefon: '' });
      restoranlariGetir();
      gosterToast('Restoran eklendi!');
    } catch (error: any) {
      gosterToast('Restoran eklenemedi: ' + error.message, 'hata');
    }
  };

  const restoranGuncelle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!duzenlenen) return;
    if (duzenlenen.sifre.length < 6) {
      gosterToast('Şifre en az 6 karakter olmalıdır.', 'uyari');
      return;
    }
    try {
      const updateData: any = {
        ad: duzenlenen.ad,
        slug: duzenlenen.slug,
        sifre: duzenlenen.sifre,
        aktif: duzenlenen.aktif,
        dizayn: duzenlenen.dizayn,
        anlasma_baslangic: duzenlenen.anlasma_baslangic ? new Date(duzenlenen.anlasma_baslangic).toISOString() : null,
        anlasma_bitis: duzenlenen.anlasma_bitis ? new Date(duzenlenen.anlasma_bitis).toISOString() : null,
        iletisim_adi: duzenlenen.iletisim_adi || null,
        iletisim_email: duzenlenen.iletisim_email || null,
        iletisim_telefon: duzenlenen.iletisim_telefon || null,
      };
      const res = await fetch('/api/superadmin/restoranlar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ operation: 'update', data: { id: duzenlenen.id, ...updateData } }),
      });
      const result = await res.json();
      if (!result.success) {
        if (result.error?.includes('duplicate')) {
          gosterToast('Bu slug zaten kullanılıyor!', 'uyari');
        } else {
          throw new Error(result.error);
        }
        return;
      }
      setDuzenlenen(null);
      restoranlariGetir();
      gosterToast('Restoran güncellendi!');
    } catch (error: any) {
      gosterToast('Güncelleme hatası: ' + error.message, 'hata');
    }
  };

  const restoranSil = async () => {
    if (!silinecekRestoran) return;
    try {
      const { data: ayarlar } = await supabase.from('ayarlar').select('logo_url').eq('restoran_id', silinecekRestoran.id).single();
      if (ayarlar?.logo_url) {
        await storageSil(ayarlar.logo_url);
      }

      const { data: urunler } = await supabase.from('urunler').select('resim_url').eq('restoran_id', silinecekRestoran.id);
      if (urunler) {
        for (const urun of urunler) {
          if (urun.resim_url) {
            await storageSil(urun.resim_url);
          }
        }
      }

      await fetch('/api/admin/ayarlar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restoran_id: silinecekRestoran.id, operation: 'delete' }),
      });
      await fetch('/api/admin/kategoriler', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restoran_id: silinecekRestoran.id, operation: 'deleteByRestoran' }),
      });
      await fetch('/api/admin/urunler', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restoran_id: silinecekRestoran.id, operation: 'deleteByRestoran' }),
      });

      const delRes = await fetch('/api/superadmin/restoranlar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ operation: 'delete', data: { id: silinecekRestoran.id } }),
      });
      const delResult = await delRes.json();
      if (!delResult.success) throw new Error(delResult.error);
      setSilinecekRestoran(null);
      restoranlariGetir();
    } catch (error: any) {
      gosterToast('Silme hatası: ' + error.message, 'hata');
    }
  };

  const menuKopyala = async () => {
    if (!kopyalanacakKaynak || !kopyalanacakHedef) return;
    if (kopyalanacakKaynak.id === kopyalanacakHedef.id) {
      gosterToast('Kaynak ve hedef restoran aynı olamaz!', 'uyari');
      return;
    }
    setKopyalaniyor(true);
    try {
      const { data: kaynakAyarlar } = await supabase.from('ayarlar').select('*').eq('restoran_id', kopyalanacakKaynak.id).single();
      if (kaynakAyarlar) {
        const { id: _, ...ayarlarVerisi } = kaynakAyarlar;
        await fetch('/api/admin/ayarlar', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ restoran_id: kopyalanacakHedef.id, operation: 'upsert', data: ayarlarVerisi }),
        });
      }

      const { data: kaynakKategoriler } = await supabase.from('kategoriler').select('*').eq('restoran_id', kopyalanacakKaynak.id);
      if (kaynakKategoriler && kaynakKategoriler.length > 0) {
        await fetch('/api/admin/kategoriler', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ restoran_id: kopyalanacakHedef.id, operation: 'deleteByRestoran' }),
        });

        for (const kat of kaynakKategoriler) {
          const { id: _, ...katVerisi } = kat;
          await fetch('/api/admin/kategoriler', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              restoran_id: kopyalanacakHedef.id,
              operation: 'insert',
              data: { ...katVerisi, restoran_id: kopyalanacakHedef.id },
            }),
          });
        }

        const { data: kaynakUrunler } = await supabase.from('urunler').select('*').eq('restoran_id', kopyalanacakKaynak.id);
        if (kaynakUrunler && kaynakUrunler.length > 0) {
          await fetch('/api/admin/urunler', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ restoran_id: kopyalanacakHedef.id, operation: 'deleteByRestoran' }),
          });

          const urunInsertler = kaynakUrunler.map(urun => {
            const { id: _, ...urunVerisi } = urun;
            return { ...urunVerisi, restoran_id: kopyalanacakHedef.id };
          });
          for (const urunVerisi of urunInsertler) {
            await fetch('/api/admin/urunler', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                restoran_id: kopyalanacakHedef.id,
                operation: 'insert',
                data: urunVerisi,
              }),
            });
          }
        }
      }

      setKopyalanacakKaynak(null);
      setKopyalanacakHedef(null);
      gosterToast('Menü kopyalandı!');
    } catch (error: any) {
      gosterToast('Kopyalama hatası: ' + error.message, 'hata');
    } finally {
      setKopyalaniyor(false);
    }
  };

  const aktiflikDegistir = async (r: Restoran) => {
    try {
      const res = await fetch('/api/superadmin/restoranlar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ operation: 'update', data: { id: r.id, aktif: !r.aktif } }),
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.error);
      restoranlariGetir();
    } catch (error: any) {
      gosterToast('Güncelleme hatası: ' + error.message, 'hata');
    }
  };

  const vitrinDegistir = async (r: Restoran) => {
    try {
      if (!r.vitrin) {
        await fetch('/api/superadmin/restoranlar', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ operation: 'updateByFilter', data: { vitrin: false }, filters: { neq: r.id } }),
        });
      }
      const res = await fetch('/api/superadmin/restoranlar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ operation: 'update', data: { id: r.id, vitrin: !r.vitrin } }),
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.error);
      restoranlariGetir();
    } catch (error: any) {
      gosterToast('Vitrin güncelleme hatası: ' + error.message, 'hata');
    }
  };

  const temizlikKontrol = async () => {
    try {
      const res = await fetch('/api/storage/debug');
      const data = await res.json();
      const sayi = data.storage?.kullanilmayan?.length || 0;
      setKullanilmayanDosya(sayi);
      setTemizlikGoster(true);
      setTemizlikSonucu(null);
    } catch (error: any) {
      gosterToast('Kontrol hatası: ' + error.message, 'hata');
    }
  };

  const temizlikBaslat = async () => {
    setTemizlikYapiliyor(true);
    setTemizlikSonucu(null);
    try {
      const res = await fetch('/api/storage/cleanup', { method: 'POST' });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setTemizlikSonucu({
        toplamDosya: data.storage.toplam,
        kullanilanDosya: data.storage.toplam - data.storage.silinen.length,
        kullanilmayanDosya: data.storage.silinen.length,
        silinenDosyalar: data.storage.silinen,
        hataliDosyalar: data.storage.hatali,
        silinenUrunler: data.urunler.silinen.length,
      });
    } catch (error: any) {
      gosterToast('Temizlik hatası: ' + error.message, 'hata');
    } finally {
      setTemizlikYapiliyor(false);
    }
  };

  if (yetkiliMi === false || yetkiliMi === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0d0d0d]">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-2 border-gold/30 border-t-gold rounded-full animate-spin mx-auto" />
          <p className="font-heading text-gold/70 text-sm tracking-widest uppercase">Kontrol Ediliyor...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0d0d0d] text-neutral-200 p-4 sm:p-6">
      <div className="max-w-5xl mx-auto space-y-6">

        <div className="flex justify-between items-center bg-dark-card border border-dark-border p-4 rounded-2xl">
          <div className="flex items-center gap-3">
            <span className="text-xl">🛡️</span>
            <h1 className="font-heading text-lg font-bold text-white uppercase">Süper Admin Paneli</h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-medium text-gold/50 uppercase">{restoranlar.length} restoran</span>
            <button
              onClick={async () => { await fetch('/api/superadmin/logout', { method: 'POST' }); window.location.href = '/admin/login'; }}
              className="bg-red-500/20 hover:bg-red-500/40 text-red-400 font-bold text-xs px-4 py-2 rounded-xl transition-all border border-red-500/30"
            >
              ÇIKIŞ
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          <div className="lg:col-span-1 space-y-4 h-fit">
            <div className="bg-dark-card border border-dark-border p-6 rounded-2xl space-y-4">
              <h3 className="font-heading text-sm font-bold text-white uppercase border-b border-dark-border pb-2">➕ Yeni Restoran Ekle</h3>
              <form onSubmit={restoranEkle} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-neutral-500 uppercase">Restoran Adı *</label>
                  <input
                    type="text"
                    value={yeniForm.ad}
                    onChange={e => {
                      const ad = e.target.value;
                      setYeniForm({ ...yeniForm, ad, slug: slugUret(ad) });
                    }}
                    className="w-full bg-dark-surface border border-dark-border p-2 rounded-xl text-sm font-medium text-white focus:outline-gold/50"
                    placeholder="Örn: Kaplan Cafe"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-neutral-500 uppercase">URL Slug *</label>
                  <input
                    type="text"
                    value={yeniForm.slug}
                    onChange={e => setYeniForm({ ...yeniForm, slug: slugUret(e.target.value) })}
                    className="w-full bg-dark-surface border border-dark-border p-2 rounded-xl text-sm font-medium text-white focus:outline-gold/50"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-neutral-500 uppercase">Admin Şifresi *</label>
                  <input
                    type="text"
                    value={yeniForm.sifre}
                    onChange={e => setYeniForm({ ...yeniForm, sifre: e.target.value })}
                    className="w-full bg-dark-surface border border-dark-border p-2 rounded-xl text-sm font-medium text-white focus:outline-gold/50"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-neutral-500 uppercase">Dizayn Şablonu</label>
                  <div className="grid grid-cols-5 gap-2">
                    {(Object.keys(DIZAYNLAR) as DizaynTuru[]).map((tur) => (
                      <div key={tur} className="flex flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => setYeniForm({ ...yeniForm, dizayn: tur })}
                          className={`flex flex-col items-center gap-1 p-2 rounded-xl border-2 transition-all ${
                            yeniForm.dizayn === tur
                              ? 'border-gold bg-gold/10'
                              : 'border-dark-border hover:border-gold/30'
                          }`}
                        >
                          <span className="text-xl">{DIZAYNLAR[tur].onizleme}</span>
                          <span className="text-[8px] font-bold text-neutral-400 uppercase">{DIZAYNLAR[tur].ad.split(' ')[0]}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setOnizlemeDizayn(tur)}
                          className="text-[8px] font-bold text-gold/60 hover:text-gold uppercase tracking-wider transition-all"
                        >
                          Önizle
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-neutral-500 uppercase">Anlaşma Başlangıç</label>
                  <input
                    type="date"
                    value={yeniForm.anlasma_baslangic}
                    onChange={e => setYeniForm({ ...yeniForm, anlasma_baslangic: e.target.value })}
                    className="w-full bg-dark-surface border border-dark-border p-2 rounded-xl text-sm font-medium text-white focus:outline-gold/50"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-neutral-500 uppercase">Anlaşma Bitiş</label>
                  <input
                    type="date"
                    value={yeniForm.anlasma_bitis}
                    onChange={e => setYeniForm({ ...yeniForm, anlasma_bitis: e.target.value })}
                    className="w-full bg-dark-surface border border-dark-border p-2 rounded-xl text-sm font-medium text-white focus:outline-gold/50"
                  />
                </div>
                <div className="border-t border-dark-border pt-3 mt-3">
                  <p className="text-[9px] text-gold/60 font-bold uppercase tracking-wider mb-3">İletişim Bilgileri (Zorunlu değil)</p>
                  <div className="space-y-2">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-neutral-500 uppercase">Yetkili Kişi</label>
                      <input
                        type="text"
                        value={yeniForm.iletisim_adi}
                        onChange={e => setYeniForm({ ...yeniForm, iletisim_adi: e.target.value })}
                        className="w-full bg-dark-surface border border-dark-border p-2 rounded-xl text-sm font-medium text-white focus:outline-gold/50"
                        placeholder="Ad Soyad"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-neutral-500 uppercase">Email</label>
                        <input
                          type="email"
                          value={yeniForm.iletisim_email}
                          onChange={e => setYeniForm({ ...yeniForm, iletisim_email: e.target.value })}
                          className="w-full bg-dark-surface border border-dark-border p-2 rounded-xl text-sm font-medium text-white focus:outline-gold/50"
                          placeholder="ornek@mail.com"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-neutral-500 uppercase">Telefon</label>
                        <input
                          type="tel"
                          value={yeniForm.iletisim_telefon}
                          onChange={e => setYeniForm({ ...yeniForm, iletisim_telefon: e.target.value })}
                          className="w-full bg-dark-surface border border-dark-border p-2 rounded-xl text-sm font-medium text-white focus:outline-gold/50"
                          placeholder="0532 123 4567"
                        />
                      </div>
                    </div>
                  </div>
                </div>
                <button type="submit" className="w-full bg-gold text-dark font-bold text-xs py-3 rounded-xl hover:bg-gold-light transition-all uppercase tracking-wide">
                  RESTORAN EKLE
                </button>
              </form>
            </div>

            <div className="bg-dark-card border border-dark-border p-6 rounded-2xl space-y-4">
              <h3 className="font-heading text-sm font-bold text-white uppercase border-b border-dark-border pb-2">📋 Menü Kopyala</h3>
              <p className="text-[10px] text-neutral-500 font-medium">Benzer menüye sahip restoranların kategorilerini ve ürünlerini kopyalar.</p>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-neutral-500 uppercase">Kaynak Restoran</label>
                <select
                  value={kopyalanacakKaynak?.id || ''}
                  onChange={e => {
                    const r = restoranlar.find(x => x.id === e.target.value);
                    setKopyalanacakKaynak(r || null);
                  }}
                  className="w-full bg-dark-surface border border-dark-border p-2 rounded-xl text-sm font-medium text-white"
                >
                  <option value="">Seçiniz...</option>
                  {restoranlar.map(r => <option key={r.id} value={r.id}>{r.ad}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-neutral-500 uppercase">Hedef Restoran</label>
                <select
                  value={kopyalanacakHedef?.id || ''}
                  onChange={e => {
                    const r = restoranlar.find(x => x.id === e.target.value);
                    setKopyalanacakHedef(r || null);
                  }}
                  className="w-full bg-dark-surface border border-dark-border p-2 rounded-xl text-sm font-medium text-white"
                >
                  <option value="">Seçiniz...</option>
                  {restoranlar.map(r => <option key={r.id} value={r.id}>{r.ad}</option>)}
                </select>
              </div>
              {kopyalanacakKaynak && kopyalanacakHedef && kopyalanacakKaynak.id !== kopyalanacakHedef.id && (
                <div className="bg-gold/10 border border-gold/30 rounded-xl p-3 text-[10px] text-gold font-medium">
                  ⚠️ <strong>{kopyalanacakHedef.ad}</strong> menüsüne ait mevcut kategoriler ve ürünler <strong>silinecek</strong>, <strong>{kopyalanacakKaynak.ad}</strong> menüsü kopyalanacak.
                </div>
              )}
              <button
                onClick={menuKopyala}
                disabled={!kopyalanacakKaynak || !kopyalanacakHedef || kopyalanacakKaynak.id === kopyalanacakHedef.id || kopyalaniyor}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-neutral-700 disabled:text-neutral-500 text-white font-bold text-xs py-3 rounded-xl transition-all uppercase tracking-wide"
              >
                {kopyalaniyor ? 'Kopyalanıyor...' : '📋 MENÜYÜ KOPYALA'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-4">
            <h3 className="font-heading text-sm font-bold text-white uppercase">📋 Tüm Restoranlar</h3>
            {loading ? (
              <div className="text-center py-12">
                <div className="w-8 h-8 border-2 border-gold/30 border-t-gold rounded-full animate-spin mx-auto" />
              </div>
            ) : restoranlar.length === 0 ? (
              <div className="text-center py-12 bg-dark-card border border-dark-border rounded-2xl">
                <p className="text-4xl mb-2">🏪</p>
                <p className="text-neutral-500 font-medium text-sm">Henüz restoran eklenmemiş</p>
              </div>
            ) : (
              <div className="space-y-3">
                {restoranlar.map(r => {
                  const anlasmKontrol = anlasmaKontrol(r.anlasma_bitis);
                  return (
                    <div key={r.id} className="bg-dark-card border border-dark-border rounded-2xl p-4 space-y-3">
                      <div className="flex items-center gap-4">
                        {r.logo_url ? (
                          <div className="w-14 h-14 rounded-xl overflow-hidden flex-shrink-0 bg-white/10">
                            <img src={r.logo_url} alt={r.ad} className="w-full h-full object-contain p-1" />
                          </div>
                        ) : (
                          <div className="w-14 h-14 rounded-full bg-dark-surface flex items-center justify-center text-xl flex-shrink-0 border border-dark-border">
                            🍽️
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="font-heading text-base font-bold text-white truncate">{r.ad}</h4>
                            {r.vitrin && (
                              <span className="text-[9px] font-bold text-amber-400 bg-amber-950/50 border border-amber-900/50 px-2 py-0.5 rounded uppercase">Vitrin</span>
                            )}
                            {r.aktif ? (
                              <span className="text-[9px] font-bold text-green-400 bg-green-950/50 border border-green-900/50 px-2 py-0.5 rounded uppercase">Aktif</span>
                            ) : (
                              <span className="text-[9px] font-bold text-red-400 bg-red-950/50 border border-red-900/50 px-2 py-0.5 rounded uppercase">Pasif</span>
                            )}
                          </div>
                          <p className="text-[10px] text-neutral-500 font-medium uppercase tracking-wider mt-0.5">/{r.slug}</p>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <span className={`text-[9px] font-bold ${anlasmKontrol.renk} uppercase`}>
                              📅 {anlasmKontrol.durum}
                            </span>
                            {r.anlasma_baslangic && (
                              <span className="text-[9px] text-neutral-600">
                                ({new Date(r.anlasma_baslangic).toLocaleDateString('tr-TR')} — {r.anlasma_bitis ? new Date(r.anlasma_bitis).toLocaleDateString('tr-TR') : '?'})
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Link
                            href={`/${r.slug}`}
                            target="_blank"
                            className="bg-dark-surface border border-dark-border text-neutral-400 hover:text-gold hover:border-gold/30 font-bold text-[10px] px-3 py-1.5 rounded-lg transition-all"
                          >
                            👁️ Menü
                          </Link>
                          <Link
                            href={`/${r.slug}/admin`}
                            target="_blank"
                            className="bg-dark-surface border border-dark-border text-neutral-400 hover:text-gold hover:border-gold/30 font-bold text-[10px] px-3 py-1.5 rounded-lg transition-all"
                          >
                            ⚙️ Admin
                          </Link>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-dark-border">
                        <button
                          onClick={() => vitrinDegistir(r)}
                          className={`font-bold text-[10px] px-3 py-1.5 rounded-lg border transition-all ${
                            r.vitrin
                              ? 'bg-amber-950/30 border-amber-900/50 text-amber-400 hover:bg-amber-950/50'
                              : 'bg-dark-surface border-dark-border text-neutral-500 hover:text-amber-400 hover:border-amber-900/50'
                          }`}
                        >
                          {r.vitrin ? '⭐ Vitrin' : '☆ Vitrin Yap'}
                        </button>

                        <button
                          onClick={() => aktiflikDegistir(r)}
                          className={`font-bold text-[10px] px-3 py-1.5 rounded-lg border transition-all ${
                            r.aktif
                              ? 'bg-green-950/30 border-green-900/50 text-green-400 hover:bg-green-950/50'
                              : 'bg-red-950/30 border-red-900/50 text-red-400 hover:bg-red-950/50'
                          }`}
                        >
                          {r.aktif ? '✅ Aktif' : '❌ Pasif'}
                        </button>

                        <button
                          onClick={() => setDuzenlenen(r)}
                          className="font-bold text-[10px] px-3 py-1.5 rounded-lg border bg-dark-surface border-dark-border text-neutral-400 hover:text-gold hover:border-gold/30 transition-all"
                        >
                          ✏️ Düzenle
                        </button>

                        <button
                          onClick={() => setQrGoster(r)}
                          className="font-bold text-[10px] px-3 py-1.5 rounded-lg border bg-dark-surface border-dark-border text-neutral-400 hover:text-green-400 hover:border-green-500/30 transition-all"
                        >
                          📱 QR Kod
                        </button>

                        <button
                          onClick={() => setSilinecekRestoran(r)}
                          className="font-bold text-[10px] px-3 py-1.5 rounded-lg border bg-red-950/30 border-red-900/50 text-red-400 hover:bg-red-950/50 transition-all ml-auto"
                        >
                          🗑️ Sil
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto mt-6">
        <div className="bg-dark-card border border-dark-border rounded-2xl overflow-hidden">
          <button
            onClick={temizlikKontrol}
            className="w-full flex items-center justify-between p-4 hover:bg-dark-surface transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-950/50 border border-purple-900/50 flex items-center justify-center">
                <span className="text-lg">🗄️</span>
              </div>
              <div className="text-left">
                <p className="text-xs font-bold text-white">Depolama Temizle</p>
                <p className="text-[10px] text-neutral-500">Kullanılmayan resimleri temizle</p>
              </div>
            </div>
            <span className="text-neutral-500 text-sm">›</span>
          </button>
        </div>
      </div>

      {duzenlenen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <form onSubmit={restoranGuncelle} className="bg-dark-card border border-dark-border w-full max-w-lg rounded-2xl p-6 space-y-4 relative max-h-[90vh] overflow-y-auto">
            <h3 className="font-heading text-lg font-bold text-white uppercase border-b border-dark-border pb-2">✏️ Restoran Düzenle</h3>
            <button type="button" onClick={() => setDuzenlenen(null)} className="absolute top-4 right-4 text-neutral-500 hover:text-white text-lg">✕</button>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-neutral-500 uppercase">Restoran Adı</label>
              <input type="text" value={duzenlenen.ad} onChange={e => setDuzenlenen({ ...duzenlenen, ad: e.target.value })} className="w-full bg-dark-surface border border-dark-border p-2 rounded-xl text-sm font-medium text-white" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-neutral-500 uppercase">URL Slug</label>
              <input type="text" value={duzenlenen.slug} onChange={e => setDuzenlenen({ ...duzenlenen, slug: slugUret(e.target.value) })} className="w-full bg-dark-surface border border-dark-border p-2 rounded-xl text-sm font-medium text-white" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-neutral-500 uppercase">Admin Şifresi</label>
              <input type="text" value={duzenlenen.sifre} onChange={e => setDuzenlenen({ ...duzenlenen, sifre: e.target.value })} className="w-full bg-dark-surface border border-dark-border p-2 rounded-xl text-sm font-medium text-white" />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-neutral-500 uppercase">Dizayn Şablonu</label>
              <div className="grid grid-cols-5 gap-2">
                {(Object.keys(DIZAYNLAR) as DizaynTuru[]).map((tur) => (
                  <div key={tur} className="flex flex-col gap-1">
                    <button
                      type="button"
                      onClick={() => setDuzenlenen({ ...duzenlenen, dizayn: tur })}
                      className={`flex flex-col items-center gap-1 p-2 rounded-xl border-2 transition-all ${
                        duzenlenen.dizayn === tur
                          ? 'border-gold bg-gold/10'
                          : 'border-dark-border hover:border-gold/30'
                      }`}
                    >
                      <span className="text-xl">{DIZAYNLAR[tur].onizleme}</span>
                      <span className="text-[8px] font-bold text-neutral-400 uppercase">{DIZAYNLAR[tur].ad.split(' ')[0]}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setOnizlemeDizayn(tur)}
                      className="text-[8px] font-bold text-gold/60 hover:text-gold uppercase tracking-wider transition-all"
                    >
                      Önizle
                    </button>
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-neutral-500 uppercase">Anlaşma Başlangıç Tarihi</label>
              <input
                type="date"
                value={duzenlenen.anlasma_baslangic ? duzenlenen.anlasma_baslangic.split('T')[0] : ''}
                onChange={e => setDuzenlenen({ ...duzenlenen, anlasma_baslangic: e.target.value ? new Date(e.target.value).toISOString() : null })}
                className="w-full bg-dark-surface border border-dark-border p-2 rounded-xl text-sm font-medium text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-neutral-500 uppercase">Anlaşma Bitiş Tarihi</label>
              <input
                type="date"
                value={duzenlenen.anlasma_bitis ? duzenlenen.anlasma_bitis.split('T')[0] : ''}
                onChange={e => setDuzenlenen({ ...duzenlenen, anlasma_bitis: e.target.value ? new Date(e.target.value).toISOString() : null })}
                className="w-full bg-dark-surface border border-dark-border p-2 rounded-xl text-sm font-medium text-white"
              />
              {duzenlenen.anlasma_bitis && (
                <div className={`text-[10px] font-bold mt-1 ${anlasmaKontrol(duzenlenen.anlasma_bitis).renk}`}>
                  📅 {anlasmaKontrol(duzenlenen.anlasma_bitis).durum}
                </div>
              )}
            </div>
            <div className="border-t border-dark-border pt-3">
              <p className="text-[9px] text-gold/60 font-bold uppercase tracking-wider mb-3">İletişim Bilgileri</p>
              <div className="space-y-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-neutral-500 uppercase">Yetkili Kişi</label>
                  <input
                    type="text"
                    value={duzenlenen.iletisim_adi || ''}
                    onChange={e => setDuzenlenen({ ...duzenlenen, iletisim_adi: e.target.value })}
                    className="w-full bg-dark-surface border border-dark-border p-2 rounded-xl text-sm font-medium text-white"
                    placeholder="Ad Soyad"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-neutral-500 uppercase">Email</label>
                    <input
                      type="email"
                      value={duzenlenen.iletisim_email || ''}
                      onChange={e => setDuzenlenen({ ...duzenlenen, iletisim_email: e.target.value })}
                      className="w-full bg-dark-surface border border-dark-border p-2 rounded-xl text-sm font-medium text-white"
                      placeholder="ornek@mail.com"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-neutral-500 uppercase">Telefon</label>
                    <input
                      type="tel"
                      value={duzenlenen.iletisim_telefon || ''}
                      onChange={e => setDuzenlenen({ ...duzenlenen, iletisim_telefon: e.target.value })}
                      className="w-full bg-dark-surface border border-dark-border p-2 rounded-xl text-sm font-medium text-white"
                      placeholder="0532 123 4567"
                    />
                  </div>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                checked={duzenlenen.aktif}
                onChange={e => setDuzenlenen({ ...duzenlenen, aktif: e.target.checked })}
                className="w-4 h-4 accent-gold cursor-pointer"
              />
              <label className="text-xs font-bold text-neutral-400 uppercase cursor-pointer select-none">Aktif</label>
            </div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setDuzenlenen(null)} className="flex-1 bg-dark-surface border border-dark-border text-neutral-400 font-bold text-xs py-3 rounded-xl hover:bg-dark-card transition-all">İPTAL</button>
              <button type="submit" className="flex-1 bg-gold text-dark font-bold text-xs py-3 rounded-xl hover:bg-gold-light transition-all uppercase">KAYDET</button>
            </div>
          </form>
        </div>
      )}

      {silinecekRestoran && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-dark-card border border-dark-border w-full max-w-sm rounded-2xl p-6 space-y-4 text-center">
            <div className="w-16 h-16 mx-auto rounded-full bg-red-950/30 border border-red-900/50 flex items-center justify-center">
              <span className="text-3xl">🗑️</span>
            </div>
            <div className="space-y-1">
              <h3 className="font-heading text-lg font-bold text-white uppercase">Restoranı Sil</h3>
              <p className="text-sm text-neutral-400">
                <strong className="text-white">{silinecekRestoran.ad}</strong> restoranını ve tüm menü verilerini silmek istediğinize emin misiniz?
              </p>
              <p className="text-[10px] text-red-400 font-bold uppercase">Bu işlem geri alınamaz!</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setSilinecekRestoran(null)}
                className="flex-1 bg-dark-surface border border-dark-border text-neutral-400 font-bold text-xs py-3 rounded-xl hover:bg-dark-card transition-all"
              >
                İPTAL
              </button>
              <button
                onClick={restoranSil}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold text-xs py-3 rounded-xl transition-all uppercase"
              >
                EVET, SİL
              </button>
            </div>
          </div>
        </div>
      )}

      {onizlemeDizayn && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-sm rounded-2xl overflow-hidden shadow-2xl relative" style={{ backgroundColor: DIZAYNLAR[onizlemeDizayn].bg }}>
            <button
              onClick={() => setOnizlemeDizayn(null)}
              className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all border"
              style={{ backgroundColor: DIZAYNLAR[onizlemeDizayn].bgCard, borderColor: DIZAYNLAR[onizlemeDizayn].border, color: DIZAYNLAR[onizlemeDizayn].textMuted }}
            >
              ✕
            </button>

            <div className="px-4 pt-8 pb-4 text-center" style={{ background: `linear-gradient(to bottom, ${DIZAYNLAR[onizlemeDizayn].goldBg}, transparent)` }}>
              <div className="w-16 h-16 mx-auto rounded-full mb-3 flex items-center justify-center text-3xl border-2" style={{ borderColor: DIZAYNLAR[onizlemeDizayn].gold, backgroundColor: DIZAYNLAR[onizlemeDizayn].bgCard }}>
                🍽️
              </div>
              <h2 className="font-heading text-xl font-bold" style={{ color: DIZAYNLAR[onizlemeDizayn].text }}>Örnek Restoran</h2>
              <p className="text-[10px] mt-1 uppercase tracking-widest" style={{ color: `${DIZAYNLAR[onizlemeDizayn].gold}99` }}>Lezzetlerimiz Sizi Bekliyor</p>
            </div>

            <div className="px-4 pb-2">
              <div className="flex gap-1.5 overflow-hidden">
                <button className="px-3 py-1.5 rounded-lg text-[9px] font-bold uppercase shrink-0" style={{ backgroundColor: DIZAYNLAR[onizlemeDizayn].gold, color: DIZAYNLAR[onizlemeDizayn].bg }}>
                  TÜMÜ
                </button>
                <button className="px-3 py-1.5 rounded-lg text-[9px] font-bold uppercase shrink-0 border" style={{ backgroundColor: DIZAYNLAR[onizlemeDizayn].bgCard, borderColor: DIZAYNLAR[onizlemeDizayn].border, color: DIZAYNLAR[onizlemeDizayn].textMuted }}>
                  BAŞLANGIÇ
                </button>
                <button className="px-3 py-1.5 rounded-lg text-[9px] font-bold uppercase shrink-0 border" style={{ backgroundColor: DIZAYNLAR[onizlemeDizayn].bgCard, borderColor: DIZAYNLAR[onizlemeDizayn].border, color: DIZAYNLAR[onizlemeDizayn].textMuted }}>
                  ANA YEMEK
                </button>
              </div>
            </div>

            <div className="px-4 py-4 space-y-3">
              <div className="flex items-center gap-3 p-3 rounded-xl border" style={{ backgroundColor: DIZAYNLAR[onizlemeDizayn].bgCard, borderColor: DIZAYNLAR[onizlemeDizayn].border }}>
                <div className="w-14 h-14 rounded-lg flex items-center justify-center text-2xl" style={{ backgroundColor: DIZAYNLAR[onizlemeDizayn].bg }}>🥗</div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-heading text-sm font-bold truncate" style={{ color: DIZAYNLAR[onizlemeDizayn].text }}>Çoban Salata</h4>
                  <p className="text-[9px] mt-0.5 truncate" style={{ color: DIZAYNLAR[onizlemeDizayn].textMuted }}>Taze mevsim yeşillikleri</p>
                </div>
                <span className="font-heading text-sm font-bold shrink-0" style={{ color: DIZAYNLAR[onizlemeDizayn].gold }}>80 ₺</span>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl border" style={{ backgroundColor: DIZAYNLAR[onizlemeDizayn].bgCard, borderColor: DIZAYNLAR[onizlemeDizayn].border }}>
                <div className="w-14 h-14 rounded-lg flex items-center justify-center text-2xl" style={{ backgroundColor: DIZAYNLAR[onizlemeDizayn].bg }}>🥩</div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-heading text-sm font-bold truncate" style={{ color: DIZAYNLAR[onizlemeDizayn].text }}>Izgara Köfte</h4>
                  <p className="text-[9px] mt-0.5 truncate" style={{ color: DIZAYNLAR[onizlemeDizayn].textMuted }}>Özel baharatlı el yapımı</p>
                </div>
                <span className="font-heading text-sm font-bold shrink-0" style={{ color: DIZAYNLAR[onizlemeDizayn].gold }}>180 ₺</span>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl border" style={{ backgroundColor: DIZAYNLAR[onizlemeDizayn].bgCard, borderColor: DIZAYNLAR[onizlemeDizayn].border }}>
                <div className="w-14 h-14 rounded-lg flex items-center justify-center text-2xl" style={{ backgroundColor: DIZAYNLAR[onizlemeDizayn].bg }}>🍰</div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-heading text-sm font-bold truncate" style={{ color: DIZAYNLAR[onizlemeDizayn].text }}>Tiramisu</h4>
                  <p className="text-[9px] mt-0.5 truncate" style={{ color: DIZAYNLAR[onizlemeDizayn].textMuted }}>İtalyan usulü</p>
                </div>
                <span className="font-heading text-sm font-bold shrink-0" style={{ color: DIZAYNLAR[onizlemeDizayn].gold }}>120 ₺</span>
              </div>
            </div>

            <div className="px-4 pb-6 text-center">
              <div className="rounded-xl p-3 border" style={{ backgroundColor: DIZAYNLAR[onizlemeDizayn].bgCard, borderColor: DIZAYNLAR[onizlemeDizayn].border }}>
                <p className="text-[8px] font-bold uppercase tracking-widest mb-1.5" style={{ color: `${DIZAYNLAR[onizlemeDizayn].gold}80` }}>İletişim</p>
                <div className="flex justify-center gap-2">
                  <span className="text-[8px] px-2 py-1 rounded border" style={{ borderColor: DIZAYNLAR[onizlemeDizayn].border, color: DIZAYNLAR[onizlemeDizayn].textAlt }}>📸 Instagram</span>
                  <span className="text-[8px] px-2 py-1 rounded border" style={{ borderColor: DIZAYNLAR[onizlemeDizayn].border, color: DIZAYNLAR[onizlemeDizayn].textAlt }}>📍 Yol Tarifi</span>
                </div>
              </div>
            </div>

            <div className="text-center pb-4 px-4">
              <p className="text-[8px] font-bold" style={{ color: DIZAYNLAR[onizlemeDizayn].textMuted }}>{DIZAYNLAR[onizlemeDizayn].ad} Dizaynı</p>
            </div>
          </div>
        </div>
      )}

      {temizlikGoster && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-dark-card border border-dark-border w-full max-w-md rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-dark-border pb-3">
              <h3 className="font-heading text-base font-bold text-white uppercase">🗄️ Depolama Temizle</h3>
              <button onClick={() => { setTemizlikGoster(false); setTemizlikSonucu(null); }} className="text-neutral-500 hover:text-white text-lg">✕</button>
            </div>

            {!temizlikSonucu ? (
              <>
                <div className="text-center py-4">
                  <div className="w-16 h-16 mx-auto rounded-full bg-purple-950/30 border border-purple-900/50 flex items-center justify-center mb-3">
                    <span className="text-3xl">🗄️</span>
                  </div>
                  {kullanilmayanDosya > 0 ? (
                    <div className="space-y-1">
                      <p className="text-white font-bold text-lg">{kullanilmayanDosya} kullanılmayan dosya bulundu</p>
                      <p className="text-neutral-400 text-sm">Bu dosyalar silinecek</p>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <p className="text-green-400 font-bold text-lg">Temizlenecek dosya yok</p>
                      <p className="text-neutral-400 text-sm">Tüm dosyalar kullanımda</p>
                    </div>
                  )}
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => { setTemizlikGoster(false); setKullanilmayanDosya(0); }}
                    className="flex-1 bg-dark-surface border border-dark-border text-neutral-400 font-bold text-xs py-3 rounded-xl hover:bg-dark-card transition-all"
                  >
                    İPTAL
                  </button>
                  <button
                    onClick={temizlikBaslat}
                    disabled={kullanilmayanDosya === 0 || temizlikYapiliyor}
                    className="flex-1 bg-purple-600 hover:bg-purple-700 disabled:bg-neutral-700 disabled:text-neutral-500 text-white font-bold text-xs py-3 rounded-xl transition-all uppercase"
                  >
                    {temizlikYapiliyor ? 'Temizleniyor...' : '🗑️ SİL'}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="text-center py-4 space-y-3">
                  <div className="w-16 h-16 mx-auto rounded-full bg-green-950/30 border border-green-900/50 flex items-center justify-center">
                    <span className="text-3xl">✅</span>
                  </div>
                  <div className="space-y-1">
                    <p className="text-white font-bold">Temizlik tamamlandı!</p>
                    <div className="text-sm text-neutral-400 space-y-1">
                      <p>Toplam dosya: <span className="text-white font-bold">{temizlikSonucu.toplamDosya}</span></p>
                      <p>Kullanımda: <span className="text-green-400 font-bold">{temizlikSonucu.kullanilanDosya}</span></p>
                      <p>Silinen dosya: <span className="text-red-400 font-bold">{temizlikSonucu.silinenDosyalar.length}</span></p>
                      {temizlikSonucu.silinenUrunler > 0 && (
                        <p>Silinen ürün: <span className="text-red-400 font-bold">{temizlikSonucu.silinenUrunler}</span></p>
                      )}
                      {temizlikSonucu.hataliDosyalar.length > 0 && (
                        <p>Hatalı: <span className="text-orange-400 font-bold">{temizlikSonucu.hataliDosyalar.length}</span></p>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => { setTemizlikGoster(false); setTemizlikSonucu(null); restoranlariGetir(); }}
                  className="w-full bg-dark-surface border border-dark-border text-neutral-400 font-bold text-xs py-3 rounded-xl hover:bg-dark-card transition-all"
                >
                  TAMAM
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {qrGoster && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-dark-card border border-dark-border w-full max-w-sm rounded-2xl p-6 space-y-4 relative">
            <button
              onClick={() => setQrGoster(null)}
              className="absolute top-4 right-4 text-neutral-500 hover:text-white text-lg"
            >
              ✕
            </button>

            <div className="text-center space-y-3">
              <h3 className="font-heading text-base font-bold text-white uppercase">📱 QR Kod</h3>
              <p className="text-[10px] text-neutral-500 font-medium">{qrGoster.ad} menü linki</p>
            </div>

            <div className="bg-white p-4 rounded-xl flex items-center justify-center" id="qr-code-svg">
              <QRCodeSVG
                value={`https://qr-menu-gold-delta.vercel.app/${qrGoster.slug}`}
                size={200}
                level="H"
                includeMargin={false}
              />
            </div>

            <div className="text-center">
              <p className="text-[9px] text-neutral-500 font-mono break-all bg-dark-surface px-3 py-2 rounded-lg border border-dark-border">
                https://qr-menu-gold-delta.vercel.app/{qrGoster.slug}
              </p>
            </div>

            <div className="space-y-2">
              <button
                onClick={() => {
                  const svg = document.querySelector('#qr-code-svg svg');
                  if (!svg) return;
                  const svgData = new XMLSerializer().serializeToString(svg);
                  const canvas = document.createElement('canvas');
                  const ctx = canvas.getContext('2d');
                  const img = new Image();
                  img.onload = () => {
                    canvas.width = img.width;
                    canvas.height = img.height;
                    if (ctx) {
                      ctx.fillStyle = '#ffffff';
                      ctx.fillRect(0, 0, canvas.width, canvas.height);
                      ctx.drawImage(img, 0, 0);
                    }
                    const link = document.createElement('a');
                    link.download = `${qrGoster.slug}-qr-kod.png`;
                    link.href = canvas.toDataURL('image/png');
                    link.click();
                  };
                  img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
                }}
                className="w-full bg-gold text-dark font-bold text-xs py-3 rounded-xl hover:bg-gold-light transition-all uppercase tracking-wide"
              >
                ⬇️ QR Kodu İndir
              </button>

              <div className="grid grid-cols-2 gap-2">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`${qrGoster.ad} menümüzü buradan inceleyebilirsiniz:\nhttps://qr-menu-gold-delta.vercel.app/${qrGoster.slug}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-green-600 hover:bg-green-700 text-white font-bold text-[10px] py-3 rounded-xl transition-all uppercase tracking-wide text-center"
                >
                  📲 WhatsApp
                </a>
                <div className="flex flex-col gap-1.5">
                  <input
                    type="email"
                    value={emailAdres}
                    onChange={e => setEmailAdres(e.target.value)}
                    placeholder="E-posta adresi"
                    className="w-full bg-dark-surface border border-dark-border p-2 rounded-xl text-[10px] font-medium text-white focus:outline-gold/50"
                  />
                  <button
                    onClick={emailGonder}
                    disabled={!emailAdres.trim() || emailGonderiyor}
                    className="bg-blue-600 hover:bg-blue-700 disabled:bg-neutral-700 disabled:text-neutral-500 text-white font-bold text-[10px] py-3 rounded-xl transition-all uppercase tracking-wide"
                  >
                    {emailGonderiyor ? 'Gönderiliyor...' : '✉️ Email Gönder'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 🔔 TOAST */}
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
