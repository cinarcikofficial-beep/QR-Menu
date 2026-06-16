'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function MusteriMenusu() {
  const [urunler, setUrunler] = useState<any[]>([]);
  const [kategoriler, setKategoriler] = useState<any[]>([]);
  const [aktifKategori, setAktifKategori] = useState('TÜMÜ');
  const [ayarlar, setAyarlar] = useState<any>(null);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [seciliDetayUrun, setSeciliDetayUrun] = useState<any | null>(null);

  useEffect(() => {
    veriGetir();
  }, []);

  const veriGetir = async () => {
    try {
      setYukleniyor(true);
      const { data: ayarData } = await supabase.from('ayarlar').select('*').eq('id', 1).single();
      if (ayarData) setAyarlar(ayarData);

      const { data: katData } = await supabase.from('kategoriler').select('*').order('sira', { ascending: true });
      if (katData) setKategoriler(katData);

      const { data: urunData } = await supabase.from('urunler').select('*').order('sira', { ascending: true });
      if (urunData) {
        // 🚨 ÇİFT YÖNLÜ STOK FİLTRESİ
        // Veritabanında kolon adı 'stokta' da olsa 'stokta_var' da olsa false olanı anında eler.
        const stoktaOlanUrunler = urunData.filter((urun: any) => 
          urun.stokta !== false && urun.stokta_var !== false
        );
        setUrunler(stoktaOlanUrunler);
      }
    } catch (error) {
      console.error("Veri çekme hatası:", error);
    } finally {
      setYukleniyor(false);
    }
  };

  

  const UrunKarti = ({ urun }: { urun: any }) => (
    <div
      onClick={() => setSeciliDetayUrun(urun)}
      className={`bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex gap-4 items-center transition-all hover:border-amber-300 cursor-pointer ${
        !urun.stokta ? 'opacity-60 grayscale' : ''
      }`}
    >
      <div className="w-20 h-20 bg-slate-100 rounded-xl overflow-hidden flex-shrink-0 border border-slate-200/60">
        {urun.resim_url ? (
          <img src={urun.resim_url} alt={urun.ad} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-2xl">🍽️</div>
        )}
      </div>
      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex items-baseline justify-between gap-2">
          <h4 className="font-black text-sm text-slate-900 uppercase truncate">{urun.ad}</h4>
          <span className="font-mono text-sm font-black text-amber-600 flex-shrink-0">{urun.fiyat} TL</span>
        </div>
        {urun.aciklama && <p className="text-xs text-slate-400 font-semibold line-clamp-2 leading-relaxed">{urun.aciklama}</p>}
        {!urun.stokta && (
          <span className="inline-block bg-red-100 text-red-700 font-bold text-[9px] px-2 py-0.5 rounded-md uppercase tracking-wider mt-1">
            GEÇİCİ OLARAK TÜKENDİ
          </span>
        )}
      </div>
    </div>
  );

  if (yukleniyor) {
    return <div className="min-h-screen flex items-center justify-center font-bold text-gray-500">Menü Yükleniyor...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-12 transition-all">
      <div className="text-center py-6 bg-white shadow-sm space-y-2">
        {ayarlar?.logo_url && <img src={ayarlar.logo_url} alt="Logo" className="h-16 mx-auto object-contain" />}
        <h1 className="text-2xl font-black uppercase text-slate-900">{ayarlar?.restoran_adi || 'Barlas Cafe'}</h1>
        <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">{ayarlar?.alt_baslik}</p>
      </div>

      <div className="max-w-4xl mx-auto px-4 mt-6 space-y-6">
        {ayarlar?.hosgeldiniz_baslik && (
          <div className="bg-gradient-to-r from-orange-500 to-amber-600 p-5 rounded-2xl text-white shadow-md">
            <h3 className="font-extrabold text-base mb-1">✨ {ayarlar.hosgeldiniz_baslik}</h3>
            <p className="text-xs opacity-90 leading-relaxed font-medium">{ayarlar.hosgeldiniz_metin}</p>
          </div>
        )}

        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none sticky top-0 bg-slate-50/90 py-2 z-10 transition-all">
          <button
            onClick={() => setAktifKategori('TÜMÜ')}
            className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all border shrink-0 shadow-sm ${aktifKategori === 'TÜMÜ' ? 'bg-amber-500 border-amber-500 text-white' : 'bg-white border-slate-200 text-slate-600'}`}
          >
            TÜMÜ
          </button>
          {kategoriler.sort((a,b) => (a.sira || 0) - (b.sira || 0)).map(k => (
            <button
              key={k.id}
              onClick={() => setAktifKategori(k.ad)}
              className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all border shrink-0 shadow-sm ${aktifKategori === k.ad ? 'bg-amber-500 border-amber-500 text-white' : 'bg-white border-slate-200 text-slate-600'}`}
            >
              {k.ad}
            </button>
          ))}
        </div>

        <div className="space-y-6">
          {aktifKategori === 'TÜMÜ' ? (
            [...kategoriler]
              .sort((a, b) => (a.sira || 0) - (b.sira || 0))
              .map((kat) => {
                const kategoriUrunleri = urunler
                  .filter((u) => u.katagori?.trim().toLocaleLowerCase('tr-TR') === kat.ad?.trim().toLocaleLowerCase('tr-TR'))
                  .sort((a, b) => (a.sira || 0) - (b.sira || 0));

                if (kategoriUrunleri.length === 0) return null;

                return (
                  <div key={kat.id} className="space-y-4">
                    <h2 className="text-lg font-black text-slate-800 uppercase tracking-widest border-l-4 border-amber-500 pl-3 transition-all">
                      {kat.ad}
                    </h2>
                    {kategoriUrunleri.map(urun => <UrunKarti key={urun.id} urun={urun} />)}
                  </div>
                );
              })
          ) : (
            <div className="space-y-4">
              {urunler
                .filter(u => u.katagori?.trim().toLocaleLowerCase('tr-TR') === aktifKategori.trim().toLocaleLowerCase('tr-TR'))
                .sort((a, b) => (a.sira || 0) - (b.sira || 0))
                .map(urun => <UrunKarti key={urun.id} urun={urun} />)}
            </div>
          )}
        </div>

        {/* İLETİŞİM ALANI */}
        {ayarlar && (
          <div className="bg-white p-5 rounded-2xl border border-slate-100 text-center space-y-3 shadow-sm pt-6 transition-all">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">İletişim & Sosyal Medya</span>
            <div className="flex flex-wrap justify-center gap-2 text-xs font-bold">
               {ayarlar.goster_website && ayarlar.website && (
                <a href={ayarlar.website.startsWith('http') ? ayarlar.website : `https://${ayarlar.website}`} target="_blank" className="bg-slate-50 border px-4 py-2 rounded-xl text-slate-600 transition-colors">🌐 Web Sitesi</a>
               )}
               {ayarlar.goster_instagram && ayarlar.instagram && (
                <a href={ayarlar.instagram.startsWith('http') ? ayarlar.instagram : `https://${ayarlar.instagram}`} target="_blank" className="bg-slate-50 border px-4 py-2 rounded-xl text-slate-600 transition-colors">📸 Instagram</a>
               )}
               {ayarlar.goster_facebook && ayarlar.facebook && (
                <a href={ayarlar.facebook.startsWith('http') ? ayarlar.facebook : `https://${ayarlar.facebook}`} target="_blank" className="bg-slate-50 border px-4 py-2 rounded-xl text-slate-600 transition-colors">🔵 Facebook</a>
               )}
               {ayarlar.goster_location && ayarlar.location && (
                <a href={ayarlar.location.startsWith('http') ? ayarlar.location : `https://${ayarlar.location}`} target="_blank" className="bg-slate-50 border px-4 py-2 rounded-xl text-slate-600 transition-colors">📍 Yol Tarifi</a>
               )}
            </div>
            
            {/* Adres Bölümü */}
            {ayarlar.goster_adress && ayarlar.adress && (
              <div className="border-t border-slate-100 pt-4 mt-2 transition-all">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Adresimiz</p>
                <p className="text-xs font-bold text-slate-600">{ayarlar.adress}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* POP-UP MODAL ALANI - DÜZELTİLDİ VE LOKALE UYGUNLAŞTIRILDI */}
      {seciliDetayUrun && (
        <div 
          className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-[9999] transition-opacity" 
          onClick={() => setSeciliDetayUrun(null)}
        >
          <div 
            className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-3xl relative border border-slate-200 flex flex-col max-h-[90vh] transition-all"
            onClick={(e) => e.stopPropagation()} // Modal içine tıklayınca kapanmasını önler
          >
            {/* Kapatma Butonu */}
            <button 
              onClick={() => setSeciliDetayUrun(null)}
              className="absolute top-4 right-4 bg-slate-100 hover:bg-slate-200 text-slate-700 w-9 h-9 rounded-full flex items-center justify-center shadow-lg transition-colors z-20 font-bold"
            >
              ✕
            </button>

            {/* Ürün Bilgileri (Büyük Resim En Üstte) shrink-0 ekleyerek kutuyu koruduk */}
            <div className="w-full h-[40vh] bg-slate-50 relative shrink-0 border-b border-slate-100">
              {seciliDetayUrun.resim_url ? (
                <img src={seciliDetayUrun.resim_url} alt={seciliDetayUrun.ad} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-7xl">🍽️</div>
              )}
            </div>

            <div className="p-8 overflow-y-auto space-y-5">
              {/* Ad ve Fiyat Yan Yana */}
              <div className="flex justify-between items-start gap-5">
                <h3 className="text-2xl font-black text-slate-950 uppercase tracking-tight leading-none transition-all">{seciliDetayUrun.ad}</h3>
                <span className="font-mono text-xl font-black text-amber-600 shrink-0 bg-amber-100 px-5 py-2 rounded-2xl border border-amber-200 transition-all">{seciliDetayUrun.fiyat} TL</span>
              </div>

              {/* Açıklama Kutusu */}
              {seciliDetayUrun.aciklama && (
                <p className="text-sm text-slate-600 font-semibold leading-relaxed bg-slate-50 p-5 rounded-xl border border-slate-100 transition-all">{seciliDetayUrun.aciklama}</p>
              )}

              {/* Stok Durumu */}
              {!seciliDetayUrun.stokta && (
                <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-5 text-center mt-3 shadow-inner transition-all">
                  <span className="text-red-800 font-black text-xs uppercase tracking-widest block">
                    BU ÜRÜN GEÇİCİ OLARAK SEVİS DIŞIDIR
                  </span>
                  <span className="text-red-500 text-xs mt-1 block">Anlayışınız için teşekkür ederiz.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}