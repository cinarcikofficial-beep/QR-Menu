'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function AdminPaneli() {
  const router = useRouter();
  const [yetkiliMi, setYetkiliMi] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);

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
    sira: 0 // Yeni ürün için varsayılan sıra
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

      const { data: katData } = await supabase.from('kategoriler').select('*').order('sira', { ascending: true });
      if (katData) setKategoriler(katData);

      // Ürünler veritabanından 'sira' sütununa göre küçükten büyüğe sıralı gelir
      const { data: urunData } = await supabase.from('urunler').select('*').order('sira', { ascending: true });
      if (urunData) setUrunler(urunData);
    } catch (error) {
      console.error("Veri yükleme hatası:", error);
    }
    setLoading(false);
  };

  // 🖼️ RESTORAN LOGOSU YÜKLEME (DOĞRUDAN 'menu-resimleri' BUCKET'INA GİDER)
  const logoYukle = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    const file = files[0];
    if (!file || !file.name) return;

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

  // 🍔 ÜRÜNLER İÇİN RESMİ 'menu-resimleri' BUCKET'INA YÜKLEME FONKSİYONU
  const urunResmiYukle = async (e: React.ChangeEvent<HTMLInputElement>, mod: 'yeni' | 'duzenle') => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    if (!file || !file.name) return;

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
        alert('Ürün resmi yüklendi! Alt kısımdan ekleme veya kaydetme işlemini tamamlayabilirsiniz.');
      }
    } catch (error: any) {
      console.error('Ürün resmi yükleme hatası:', error);
      alert(`Resim yüklenemedi: ${error.message}`);
    } finally {
      setUrunResimYukleniyor(false);
    }
  };

  // 💾 METİNSEL GENEL AYARLARI KAYDETME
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
    e.preventDefault();
    if (!duzenlenenKategori.ad.trim()) return;
    try {
      const { error } = await supabase.from('kategoriler').update({
        ad: duzenlenenKategori.ad.toUpperCase(),
        sira: parseInt(duzenlenenKategori.sira) || 0
      }).eq('id', duzenlenenKategori.id);

      if (error) throw error;
      setDuzenlenenKategori(null);
      veriGetir();
    } catch (error) {
      console.error(error);
      alert('Kategori güncellenirken hata oluştu.');
    }
  };

  const kategoriSil = async (id: number) => {
    if (!confirm('Bu kategoriyi silmek istediğinize emin misiniz?')) return;
    try {
      const { error = null } = await supabase.from('kategoriler').delete().eq('id', id);
      if (error) throw error;
      veriGetir();
    } catch (error) {
      console.error(error);
      alert('Kategori silinirken hata oluştu.');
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
        sira: parseInt(yeniUrun.sira.toString()) || 0 // Girilen sıra değerini kaydeder
      }]);
      if (error) throw error;
      setYeniUrun({ ad: '', fiyat: '', katagori: '', resim_url: '', aciklama: '', sira: 0 });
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
        sira: parseInt(duzenlenenUrun.sira.toString()) || 0 // Güncellenen sıra değerini kaydeder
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

  const filtrelenirUrunler = adminAktifKategori === 'HEPSİ' 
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
    <div className="min-h-screen bg-slate-100 p-6 text-slate-800">
      
      {/* ÜST PANEL NAV */}
      <div className="max-w-7xl mx-auto flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm mb-6">
        <div className="flex items-center gap-2">
          <span className="text-xl">⚙️</span>
          <h1 className="text-lg font-black uppercase text-slate-900">Yönetim Paneli</h1>
        </div>
        <button
          onClick={() => {
            localStorage.clear();
            sessionStorage.clear();
            window.location.href = '/login';
          }}
          className="bg-red-500 hover:bg-red-600 text-white font-bold text-xs px-4 py-2 rounded-xl transition-all shadow-sm"
        >
          GÜVENLİ ÇIKIŞ
        </button>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* SOL PANEL - AYARLAR VE KATEGORİ YÖNETİMİ */}
        <div className="lg:col-span-1 space-y-6">
          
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

            {/* RESİM SEÇEREK LOGO BELİRLEME BÖLÜMÜ */}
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
              {logoYukleniyor && <p className="text-[10px] text-amber-600 font-bold animate-pulse">Logo yükleniyor ve doğrudan kaydediliyor...</p>}
            </div>

            {/* SOSYAL MEDYA PANELİ VE TOGGLE BUTONLARI */}
            <div className="border-t pt-2 space-y-3">
              <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-wider">🔗 Canlı mönü gösterim tercihleri</h4>
              
              {/* Instagram */}
              <div className="space-y-1 bg-slate-50 p-2 rounded-xl border">
                <div className="flex justify-between items-center">
                  <label className="text-[11px] font-black text-slate-600 uppercase">Instagram</label>
                  <button 
                    type="button"
                    onClick={() => setAyarlar({...ayarlar, goster_instagram: !ayarlar.goster_instagram})}
                    className={`text-[9px] font-black px-2 py-0.5 rounded uppercase transition-all ${ayarlar.goster_instagram ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}
                  >
                    {ayarlar.goster_instagram ? 'AÇIK' : 'GİZLİ'}
                  </button>
                </div>
                <input type="text" value={ayarlar.instagram || ''} onChange={e => setAyarlar({...ayarlar, instagram: e.target.value})} className="w-full bg-white border p-1.5 rounded-lg text-xs" placeholder="www.instagram.com/..." />
              </div>

              {/* Facebook */}
              <div className="space-y-1 bg-slate-50 p-2 rounded-xl border">
                <div className="flex justify-between items-center">
                  <label className="text-[11px] font-black text-slate-600 uppercase">Facebook</label>
                  <button 
                    type="button"
                    onClick={() => setAyarlar({...ayarlar, goster_facebook: !ayarlar.goster_facebook})}
                    className={`text-[9px] font-black px-2 py-0.5 rounded uppercase transition-all ${ayarlar.goster_facebook ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}
                  >
                    {ayarlar.goster_facebook ? 'AÇIK' : 'GİZLİ'}
                  </button>
                </div>
                <input type="text" value={ayarlar.facebook || ''} onChange={e => setAyarlar({...ayarlar, facebook: e.target.value})} className="w-full bg-white border p-1.5 rounded-lg text-xs" placeholder="www.facebook.com/..." />
              </div>

              {/* Web Sitesi */}
              <div className="space-y-1 bg-slate-50 p-2 rounded-xl border">
                <div className="flex justify-between items-center">
                  <label className="text-[11px] font-black text-slate-600 uppercase">Web Sitesi</label>
                  <button 
                    type="button"
                    onClick={() => setAyarlar({...ayarlar, goster_website: !ayarlar.goster_website})}
                    className={`text-[9px] font-black px-2 py-0.5 rounded uppercase transition-all ${ayarlar.goster_website ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}
                  >
                    {ayarlar.goster_website ? 'AÇIK' : 'GİZLİ'}
                  </button>
                </div>
                <input type="text" value={ayarlar.website || ''} onChange={e => setAyarlar({...ayarlar, website: e.target.value})} className="w-full bg-white border p-1.5 rounded-lg text-xs" placeholder="https://..." />
              </div>

              {/* Konum Linki */}
              <div className="space-y-1 bg-slate-50 p-2 rounded-xl border">
                <div className="flex justify-between items-center">
                  <label className="text-[11px] font-black text-slate-600 uppercase">Harita Konum Linki</label>
                  <button 
                    type="button"
                    onClick={() => setAyarlar({...ayarlar, goster_location: !ayarlar.goster_location})}
                    className={`text-[9px] font-black px-2 py-0.5 rounded uppercase transition-all ${ayarlar.goster_location ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}
                  >
                    {ayarlar.goster_location ? 'AÇIK' : 'GİZLİ'}
                  </button>
                </div>
                <input type="text" value={ayarlar.location || ''} onChange={e => setAyarlar({...ayarlar, location: e.target.value})} className="w-full bg-white border p-1.5 rounded-lg text-xs" />
              </div>

              {/* Açık Adres */}
              <div className="space-y-1 bg-slate-50 p-2 rounded-xl border">
                <div className="flex justify-between items-center">
                  <label className="text-[11px] font-black text-slate-600 uppercase">Açık Adres Metni</label>
                  <button 
                    type="button"
                    onClick={() => setAyarlar({...ayarlar, goster_adress: !ayarlar.goster_adress})}
                    className={`text-[9px] font-black px-2 py-0.5 rounded uppercase transition-all ${ayarlar.goster_adress ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}
                  >
                    {ayarlar.goster_adress ? 'AÇIK' : 'GİZLİ'}
                  </button>
                </div>
                <input type="text" value={ayarlar.adress || ''} onChange={e => setAyarlar({...ayarlar, adress: e.target.value})} className="w-full bg-white border p-1.5 rounded-lg text-xs font-semibold" placeholder="Ataşehir - İstanbul" />
              </div>
            </div>

            <button type="submit" className="w-full bg-slate-900 text-white text-xs font-bold py-3 rounded-xl hover:bg-slate-800 transition-all uppercase tracking-wide">
              DEĞİŞİKLİKLERİ KAYDET
            </button>
          </form>

          {/* KATEGORİ LİSTELEME VE EKLEME */}
          <div className="bg-white p-6 rounded-2xl shadow-sm space-y-4">
            <h3 className="font-black text-sm uppercase border-b pb-2 flex items-center gap-2">📁 Kategori Yönetimi</h3>
            
            <form onSubmit={kategoriEkle} className="flex gap-2">
              <input 
                type="text" 
                placeholder="YENİ KATEGORİ ADI" 
                value={yeniKategoriAd}
                onChange={e => setYeniKategoriAd(e.target.value)}
                className="flex-1 bg-slate-50 border p-2 rounded-xl text-sm font-bold uppercase placeholder:text-slate-300"
              />
              <button type="submit" className="bg-amber-500 text-white font-bold text-xs px-4 rounded-xl hover:bg-amber-600">+</button>
            </form>

            <div className="divide-y max-h-48 overflow-y-auto pr-1">
              {kategoriler.map((kat) => (
                <div key={kat.id} className="flex justify-between items-center py-2">
                  <div className="flex flex-col">
                    <span className="text-xs font-black uppercase text-slate-700">{kat.ad}</span>
                    <span className="text-[9px] text-slate-400 font-bold">Sıra: {kat.sira}</span>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setDuzenlenenKategori(kat)} className="text-amber-600 hover:text-amber-700 text-xs font-bold">Düzenle</button>
                    <button type="button" onClick={() => kategoriSil(kat.id)} className="text-red-500 hover:text-red-700 text-xs font-bold">Sil</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* SAĞ PANEL - FİLTRELER VE MÖNÜ ÜRÜNLERİ */}
        <div className="lg:col-span-2 space-y-6">
          
          <div className="bg-white p-4 rounded-2xl shadow-sm flex gap-2 overflow-x-auto min-h-[64px] items-center">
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

          <div className="space-y-3">
            <h3 className="font-black text-sm uppercase text-slate-500 tracking-wider px-2">📦 Menü Ürünleri ({filtrelenirUrunler.length})</h3>
            
            <div className="max-h-[400px] overflow-y-auto space-y-3 pr-1">
              {filtrelenirUrunler.map((urun) => (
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
                        {/* 🌟 LİSTEDE SIRA NUMARASI GÖSTERGESİ */}
                        <span className="bg-blue-50 text-blue-600 font-black text-[9px] px-1.5 py-0.5 rounded uppercase">Sıra: {urun.sira ?? 0}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button type="button" onClick={() => setDuzenlenenUrun(urun)} className="bg-amber-50 text-amber-700 font-bold text-xs px-3 py-1.5 rounded-lg border border-amber-200 hover:bg-amber-100">Düzenle</button>
                    <button type="button" onClick={() => urunSil(urun.id)} className="bg-red-50 text-red-600 font-bold text-xs px-3 py-1.5 rounded-lg border border-red-100 hover:bg-red-100">Sil</button>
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
                <input type="text" value={yeniUrun.ad} onChange={e => setYeniUrun({...yeniUrun, ad: e.target.value})} className="w-full bg-slate-50 border p-2 rounded-xl text-sm font-semibold" placeholder="Örn: ADANA KEBAP" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Fiyat * (TL)</label>
                <input type="number" step="0.01" value={yeniUrun.fiyat} onChange={e => setYeniUrun({...yeniUrun, fiyat: e.target.value})} className="w-full bg-slate-50 border p-2 rounded-xl text-sm font-semibold" placeholder="Örn: 240" />
              </div>
              {/* 🌟 YENİ ÜRÜN İÇİN SIRA GİRDİSİ */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Sıralama No (Sıra)</label>
                <input type="number" value={yeniUrun.sira} onChange={e => setYeniUrun({...yeniUrun, sira: parseInt(e.target.value) || 0})} className="w-full bg-slate-50 border p-2 rounded-xl text-sm font-semibold" placeholder="Örn: 1" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Kategori Seçimi *</label>
                <select value={yeniUrun.katagori} onChange={e => setYeniUrun({...yeniUrun, katagori: e.target.value})} className="w-full bg-slate-50 border p-2 rounded-xl text-sm font-bold text-slate-700">
                  <option value="">KATEGORİ SEÇİNİZ</option>
                  {kategoriler.map(k => <option key={k.id} value={k.ad}>{k.ad}</option>)}
                </select>
              </div>
              
              {/* ÜRÜN DOSYA SEÇME ALANI */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase block">Ürün Görseli (Dosya Seç)</label>
                <div className="flex items-center gap-2 border bg-slate-50 p-1.5 rounded-xl">
                  <input 
                    type="file" 
                    accept="image/*" 
                    onChange={(e) => urunResmiYukle(e, 'yeni')}
                    className="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2 file:rounded-lg file:border-0 file:text-[10px] file:font-black file:bg-amber-100 file:text-amber-700 hover:file:bg-amber-200 cursor-pointer"
                    disabled={urunResimYukleniyor}
                  />
                  {yeniUrun.resim_url && <span className="text-green-600 text-xs font-bold shrink-0">🟢 Seçildi</span>}
                </div>
                {urunResimYukleniyor && <p className="text-[9px] text-amber-600 font-bold animate-pulse">Görsel yükleniyor...</p>}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase">Ürün Açıklaması</label>
              <textarea value={yeniUrun.aciklama} onChange={e => setYeniUrun({...yeniUrun, aciklama: e.target.value})} className="w-full bg-slate-50 border p-2 rounded-xl text-sm h-20 font-semibold" placeholder="Ürün detayları..." />
            </div>

            <button type="submit" className="w-full bg-amber-500 hover:bg-amber-600 text-white font-black text-xs py-3 rounded-xl shadow-sm transition-all uppercase tracking-wider">
              YENİ ÜRÜNÜ MENÜYE EKLE
            </button>
          </form>

        </div>
      </div>

      {/* 📁 MODAL - KATEGORİ DÜZENLEME */}
      {duzenlenenKategori && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <form onSubmit={kategoriGuncelle} className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-black text-slate-900 uppercase border-b pb-2">✏️ Kategoriyi Düzenle</h3>
            
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase">Kategori Adı</label>
              <input 
                type="text" 
                value={duzenlenenKategori.ad} 
                onChange={e => setDuzenlenenKategori({...duzenlenenKategori, ad: e.target.value})} 
                className="w-full bg-slate-50 border p-2 rounded-xl text-sm font-bold uppercase" 
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase">Sıralama No (Sira)</label>
              <input 
                type="number" 
                value={duzenlenenKategori.sira || 0} 
                onChange={e => setDuzenlenenKategori({...duzenlenenKategori, sira: e.target.value})} 
                className="w-full bg-slate-50 border p-2 rounded-xl text-sm font-bold" 
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setDuzenlenenKategori(null)} className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs py-3 rounded-xl transition-all">İPTAL</button>
              <button type="submit" className="flex-1 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs py-3 rounded-xl shadow-sm transition-all">GÜNCELLE</button>
            </div>
          </form>
        </div>
      )}

      {/* 📦 MODAL - ÜRÜN DÜZENLEME */}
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
              {/* 🌟 DÜZENLEME MODALINDA SIRA DEĞİŞTİRME GİRDİSİ */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Sıralama No (Sıra)</label>
                <input type="number" value={duzenlenenUrun.sira || 0} onChange={e => setDuzenlenenUrun({...duzenlenenUrun, sira: parseInt(e.target.value) || 0})} className="w-full bg-slate-50 border p-2 rounded-xl text-sm font-bold" />
              </div>
            </div>

            {/* GÖRSEL SEÇİM ALANI */}
            <div className="space-y-1 bg-slate-50 p-3 rounded-xl border">
              <label className="text-xs font-bold text-slate-500 uppercase block">Ürün Görselini Değiştir</label>
              
              {duzenlenenUrun.resim_url && (
                <div className="w-16 h-16 bg-white border rounded-xl overflow-hidden mb-2 flex items-center justify-center">
                  <img src={duzenlenenUrun.resim_url} className="w-full h-full object-cover" />
                </div>
              )}

              <input 
                type="file" 
                accept="image/*" 
                onChange={(e) => urunResmiYukle(e, 'duzenle')}
                className="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-black file:bg-amber-100 file:text-amber-700 hover:file:bg-amber-200 cursor-pointer"
                disabled={urunResimYukleniyor}
              />
              {urunResimYukleniyor && <p className="text-[10px] text-amber-600 font-bold animate-pulse">Yeni görsel yükleniyor...</p>}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase">Açıklama</label>
              <textarea value={duzenlenenUrun.aciklama || ''} onChange={e => setDuzenlenenUrun({...duzenlenenUrun, aciklama: e.target.value})} className="w-full bg-slate-50 border p-2 rounded-xl text-sm h-20" />
            </div>

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setDuzenlenenUrun(null)} className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs py-3 rounded-xl transition-all">İPTAL</button>
              <button type="submit" className="flex-1 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs py-3 rounded-xl shadow-sm transition-all">DEĞİŞİKLİKLERİ KAYDET</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL - ÜRÜN DETAY GÖSTERİMİ */}
      {seciliDetayUrun && !duzenlenenUrun && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50" onClick={() => setSeciliDetayUrun(null)}>
          <div className="bg-white w-full max-w-md rounded-3xl overflow-hidden shadow-2xl relative" onClick={e => e.stopPropagation()}>
            <button type="button" onClick={() => setSeciliDetayUrun(null)} className="absolute top-3 right-3 bg-black/50 hover:bg-black/70 text-white w-8 h-8 rounded-full flex items-center justify-center text-sm font-black z-10">✕</button>
            <div className="w-full h-64 bg-slate-100 relative">
              {seciliDetayUrun.resim_url ? <img src={seciliDetayUrun.resim_url} alt={seciliDetayUrun.ad} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-5xl">🍽️</div>}
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-2">
                <span className="bg-amber-100 text-amber-800 font-black text-[10px] px-2.5 py-1 rounded-lg uppercase">{seciliDetayUrun.katagori}</span>
                <span className="bg-blue-100 text-blue-800 font-black text-[10px] px-2.5 py-1 rounded-lg uppercase">Sıra: {seciliDetayUrun.sira ?? 0}</span>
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