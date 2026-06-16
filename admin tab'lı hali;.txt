'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';

export default function AdminPaneli() {
  const router = useRouter();
  const [yetkiliMi, setYetkiliMi] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);

  // 📂 SEKME (TAB) KONTROLÜ İÇİN STATE
  const [aktifSekme, setAktifSekme] = useState<'ayarlar' | 'kategoriler' | 'urunler'>('ayarlar');

  // VERİ STATE'LERİ
  const [urunler, setUrunler] = useState<any[]>([]);
  const [kategoriler, setKategoriler] = useState<any[]>([]);
  const [adminAktifKategori, setAdminAktifKategori] = useState('HEPSİ');
  const [seciliDetayUrun, setSeciliDetayUrun] = useState<any | null>(null);
  const [logoYukleniyor, setLogoYukleniyor] = useState(false);
  const [urunResimYukleniyor, setUrunResimYukleniyor] = useState(false);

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
    goster_website: true,
    goster_instagram: true,
    goster_facebook: true,
    goster_location: true,
    goster_adress: true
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
    const girisLocalStorage = localStorage.getItem('isAdmin');
    const girisSessionStorage = sessionStorage.getItem('isAdmin');
    
    if (girisLocalStorage === 'true' || girisSessionStorage === 'true') {
      setYetkiliMi(true);
      veriGetir();
    } else {
      setYetkiliMi(false);
      setLoading(false);
      router.push('/login');
    }
  }, [router]);

  // 📥 VERİ ÇEKME FONKSİYONU
  const veriGetir = async () => {
    setLoading(true);
    try {
      const { data: ayarData } = await supabase.from('ayarlar').select('*').eq('id', 1).single();
      if (ayarData) {
        setAyarlar({
          ...ayarData,
          goster_website: ayarData.goster_website ?? true,
          goster_instagram: ayarData.goster_instagram ?? true,
          goster_facebook: ayarData.goster_facebook ?? true,
          goster_location: ayarData.goster_location ?? true,
          goster_adress: ayarData.goster_adress ?? true
        });
      }

      const { data: katData } = await supabase.from('kategoriler').select('*').order('sira', { ascending: true }).order('id', { ascending: true });
      if (katData) setKategoriler(katData);

      const { data: urunData } = await supabase.from('urunler').select('*').order('sira', { ascending: true });
      if (urunData) setUrunler(urunData);
    } catch (error) {
      console.error("Veri yükleme hatası:", error);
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
      const dosyaAdiParcalari = file.name.split('.');
      const dosyaUzantisi = dosyaAdiParcalari.length > 1 ? dosyaAdiParcalari.pop()?.toLowerCase() : 'png';
      const temizDosyaAdi = `logo-${Date.now()}.${dosyaUzantisi}`;

      const { error: uploadError } = await supabase.storage
        .from('menu-resimleri')
        .upload(temizDosyaAdi, file, { cacheControl: '0', upsert: true });

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage.from('menu-resimleri').getPublicUrl(temizDosyaAdi);

      if (publicUrlData?.publicUrl) {
        const guncelUrl = `${publicUrlData.publicUrl}?t=${Date.now()}`;
        setAyarlar(prev => ({ ...prev, logo_url: guncelUrl }));

        const { error: dbError } = await supabase
          .from('ayarlar')
          .update({ logo_url: guncelUrl })
          .eq('id', 1);

        if (dbError) throw dbError;
        alert('Restoran logosu başarıyla güncellendi!');
      }
    } catch (error: any) {
      console.error('Logo yükleme hatası:', error);
      alert(`Logo güncellenemedi: ${error.message}`);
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
      const dosyaAdiParcalari = file.name.split('.');
      const dosyaUzantisi = dosyaAdiParcalari.length > 1 ? dosyaAdiParcalari.pop()?.toLowerCase() : 'png';
      const temizDosyaAdi = `urun-${Date.now()}.${dosyaUzantisi}`;

      const { error: uploadError } = await supabase.storage
        .from('menu-resimleri')
        .upload(temizDosyaAdi, file, { cacheControl: '0', upsert: true });

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage.from('menu-resimleri').getPublicUrl(temizDosyaAdi);

      if (publicUrlData?.publicUrl) {
        const urunGorselUrl = publicUrlData.publicUrl;
        if (mod === 'yeni') {
          setYeniUrun(prev => ({ ...prev, resim_url: urunGorselUrl }));
        } else if (mod === 'duzenle' && duzenlenenUrun) {
          setDuzenlenenUrun(prev => ({ ...prev, resim_url: urunGorselUrl }));
        }
        alert('Ürün resmi yüklendi!');
      }
    } catch (error: any) {
      console.error('Ürün resmi yükleme hatası:', error);
      alert(`Resim yüklenemedi: ${error.message}`);
    } finally {
      setUrunResimYukleniyor(false);
    }
  };

  // 💾 GENEL AYARLARI KAYDETME
  const ayarKaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { error } = await supabase.from('ayarlar').update(ayarlar).eq('id', 1);
      if (error) throw error;
      alert('Tüm genel değişiklikler başarıyla kaydedildi!');
    } catch (error) {
      console.error(error);
      alert('Ayarlar kaydedilirken hata oluştu.');
    }
  };

  // 📁 KATEGORİ İŞLEMLERİ
  const kategoriEkle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!yeniKategoriAd.trim()) return;
    try {
      const yeniSira = kategoriler.length + 1;
      const { error } = await supabase.from('kategoriler').insert([{ ad: yeniKategoriAd.toUpperCase(), sira: yeniSira }]);
      if (error) throw error;
      setYeniKategoriAd('');
      veriGetir();
    } catch (error) {
      console.error(error);
      alert('Kategori eklenemedi.');
    }
  };

  const kategoriGuncelle = async (e: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!duzenlenenKategori.ad.trim()) return;
    try {
      const eskiKategori = kategoriler.find(k => k.id === duzenlenenKategori.id);
      const eskiAd = eskiKategori?.ad;
      const yeniAd = duzenlenenKategori.ad.toUpperCase();

      const { error: katError } = await supabase.from('kategoriler').update({
        ad: yeniAd,
        sira: parseInt(duzenlenenKategori.sira) || 0
      }).eq('id', duzenlenenKategori.id);

      if (katError) throw katError;

      if (eskiAd && eskiAd !== yeniAd) {
        const { error: urunError } = await supabase
          .from('urunler')
          .update({ katagori: yeniAd })
          .eq('katagori', eskiAd);
        
        if (urunError) throw urunError;
      }

      // El ile sıra numarası değiştirilirse de çakışmaları çözüp listeyi 1'den N'e mühürler
      const { data: guncelKatlar } = await supabase.from('kategoriler').select('*').order('sira', { ascending: true }).order('id', { ascending: true });
      if (guncelKatlar) {
        const tamirIndexleri = guncelKatlar.map((item, idx) => 
          supabase.from('kategoriler').update({ sira: idx + 1 }).eq('id', item.id)
        );
        await Promise.all(tamirIndexleri);
      }

      setDuzenlenenKategori(null);
      await veriGetir();
    } catch (error) {
      console.error(error);
      alert('Kategori güncellenirken hata oluştu.');
    }
  };

  const kategoriSil = async (id: number) => {
    if (!confirm('Bu kategoriyi silmek istediğinize emin misiniz?')) return;
    try {
      const { error } = await supabase.from('kategoriler').delete().eq('id', id);
      if (error) throw error;

      // Bir kategori silindiğinde arada boşluk kalmaması için tüm listeyi yeniden indeksler
      const { data: guncelKatlar } = await supabase.from('kategoriler').select('*').order('sira', { ascending: true }).order('id', { ascending: true });
      if (guncelKatlar) {
        const tamirIndexleri = guncelKatlar.map((item, idx) => 
          supabase.from('kategoriler').update({ sira: idx + 1 }).eq('id', item.id)
        );
        await Promise.all(tamirIndexleri);
      }

      veriGetir();
    } catch (error) {
      console.error(error);
      alert('Kategori silinemedi.');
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
      const tumGuncellemeler = yeniListe.map((item, idx) => {
        return supabase
          .from('kategoriler')
          .update({ sira: idx + 1 })
          .eq('id', item.id);
      });

      await Promise.all(tumGuncellemeler);
      await veriGetir();
    } catch (error) {
      console.error(error);
      alert('Sıralama güncellenirken bir hata oluştu.');
    }
  };

  // 📦 ÜRÜN İŞLEMLERİ
  const urunEkle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!yeniUrun.ad || !yeniUrun.fiyat || !yeniUrun.katagori) {
      alert('Lütfen Ad, Fiyat ve Kategori alanlarını doldurun.');
      return;
    }
    try {
      const { error } = await supabase.from('urunler').insert([{
        ad: yeniUrun.ad.toUpperCase(),
        fiyat: parseFloat(yeniUrun.fiyat),
        katagori: yeniUrun.katagori,
        resim_url: yeniUrun.resim_url,
        aciklama: yeniUrun.aciklama,
        sira: parseInt(yeniUrun.sira.toString()) || 0,
        stokta: yeniUrun.stokta
      }]);
      if (error) throw error;
      setYeniUrun({ ad: '', fiyat: '', katagori: '', resim_url: '', aciklama: '', sira: 0, stokta: true });
      veriGetir();
      alert('Yeni ürün başarıyla menüye eklendi!');
    } catch (error) {
      console.error(error);
      alert('Ürün eklenirken hata oluştu.');
    }
  };

  const urunSil = async (id: number) => {
    if (!confirm('Bu ürünü silmek istediğinize emin misiniz?')) return;
    try {
      const { error } = await supabase.from('urunler').delete().eq('id', id);
      if (error) throw error;
      veriGetir();
    } catch (error) {
      console.error(error);
      alert('Ürün silinemedi.');
    }
  };

  const urunGuncelle = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { error } = await supabase.from('urunler').update({
        ad: duzenlenenUrun.ad.toUpperCase(),
        fiyat: parseFloat(duzenlenenUrun.fiyat),
        katagori: duzenlenenUrun.katagori,
        resim_url: duzenlenenUrun.resim_url,
        aciklama: duzenlenenUrun.aciklama,
        sira: parseInt(duzenlenenUrun.sira.toString()) || 0,
        stokta: duzenlenenUrun.stokta
      }).eq('id', duzenlenenUrun.id);

      if (error) throw error;
      setDuzenlenenUrun(null);
      veriGetir();
      alert('Ürün başarıyla güncellendi!');
    } catch (error) {
      console.error(error);
      alert('Ürün güncellenemedi.');
    }
  };

  const filtrelenmisUrunler = adminAktifKategori === 'HEPSİ' 
    ? urunler 
    : urunler.filter(u => u.katagori === adminAktifKategori);

  if (yetkiliMi !== true) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 font-black text-xs text-slate-400 uppercase tracking-wider">
        Güvenli Alan Kontrol Ediliyor...
      </div>
    );
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center font-bold text-gray-500">Admin Paneli Yükleniyor...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-100 p-4 sm:p-6 text-slate-800">
      
      {/* ÜST PANEL NAV */}
      <div className="max-w-7xl mx-auto flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm mb-6">
        <div className="flex items-center gap-2">
          <span className="text-xl">⚙️</span>
          <h1 className="text-lg font-black uppercase text-slate-900">Yönetim Paneli</h1>
        </div>

        <Link 
          href="/" 
          target="_blank" 
          className="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-1 shadow-sm"
        >
          🌐 Müşteri Ekranına Git
        </Link>

        <button
          onClick={() => {
            localStorage.clear();
            sessionStorage.clear();
            router.push('/login');
          }}
          className="bg-red-500 hover:bg-red-600 text-white font-bold text-xs px-4 py-2 rounded-xl transition-all shadow-sm"
        >
          GÜVENLİ ÇIKIŞ
        </button>
      </div>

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
                  <div className="w-20 h-20 bg-white border rounded-xl overflow-hidden mb-2 flex items-center justify-center">
                    <img src={ayarlar.logo_url} className="w-full h-full object-contain p-1" />
                  </div>
                )}
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={logoYukle} 
                  className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-black file:bg-amber-100 file:text-amber-700 hover:file:bg-amber-200 cursor-pointer"
                  disabled={logoYukleniyor}
                />
              </div>

              {/* SOSYAL MEDYA PANELİ */}
              <div className="border-t pt-2 space-y-3">
                <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-wider">🔗 Canlı mönü gösterim tercihleri</h4>
                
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

              <button type="submit" className="w-full bg-slate-900 text-white text-xs font-bold py-3 rounded-xl hover:bg-slate-800 transition-all uppercase tracking-wide">
                DEĞİŞİKLİKLERİ KAYDET
              </button>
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
              <h3 className="font-black text-sm uppercase border-b pb-2 flex items-center gap-2">📁 Mevcut Kategoriler</h3>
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
                                <span className="text-xs font-black uppercase text-slate-800 tracking-tight">{kat.ad}</span>
                                <span className="text-[10px] text-slate-400 font-bold bg-white px-1.5 py-0.5 rounded border border-slate-200/60 w-fit mt-0.5">Sıra: {kat.sira}</span>
                              </div>
                            </div>

                            <div className="flex gap-3 shrink-0">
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
              <h3 className="font-black text-sm uppercase text-slate-500 tracking-wider px-2">📦 Menü Ürünleri ({filtrelenmisUrunler.length})</h3>
              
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
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Ürün Adı *</label>
                  <input type="text" value={yeniUrun.ad} onChange={e => setYeniUrun({...yeniUrun, ad: e.target.value})} className="w-full bg-slate-50 border p-2 rounded-xl text-sm font-semibold focus:outline-amber-500" placeholder="Örn: ADANA KEBAP" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Fiyat * (TL)</label>
                  <input type="number" step="0.01" value={yeniUrun.fiyat} onChange={e => setYeniUrun({...yeniUrun, fiyat: e.target.value})} className="w-full bg-slate-50 border p-2 rounded-xl text-sm font-semibold focus:outline-amber-500" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Sıralama No (Sıra)</label>
                  <input type="number" value={yeniUrun.sira} onChange={e => setYeniUrun({...yeniUrun, sira: parseInt(e.target.value) || 0})} className="w-full bg-slate-50 border p-2 rounded-xl text-sm font-semibold focus:outline-amber-500" />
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
                  <div className="flex items-center gap-2 border bg-slate-50 p-1.5 rounded-xl">
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={(e) => urunResmiYukle(e, 'yeni')}
                      className="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2 cursor-pointer"
                    />
                  </div>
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
              <label className="text-xs font-bold text-slate-500 uppercase block">Ürün Görselini Değiştir</label>
              <input 
                type="file" 
                accept="image/*" 
                onChange={(e) => urunResmiYukle(e, 'duzenle')}
                className="w-full text-xs text-slate-500"
              />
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

    </div>
  );
}