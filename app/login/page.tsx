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
      if (urunData) setUrunler(urunData);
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
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-12">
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

        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none sticky top-0 bg-slate-50/90 backdrop-blur py-2 z-10">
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
                    <h2 className="text-lg font-black text-slate-800 uppercase tracking-widest border-l-4 border-amber-500 pl-3">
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
          <div className="bg-white p-5 rounded-2xl border border-slate-100 text-center space-y-3 shadow-sm pt-6">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">İletişim & Sosyal Medya</span>
            <div className="flex flex-wrap justify-center gap-2 text-xs font-bold">
               {ayarlar.goster_website && ayarlar.website && (
                <a href={ayarlar.website.startsWith('http') ? ayarlar.website : `https://${ayarlar.website}`} target="_blank" className="bg-slate-50 border px-4 py-2 rounded-xl text-slate-600">🌐 Web Sitesi</a>
               )}
               {ayarlar.goster_instagram && ayarlar.instagram && (
                <a href={ayarlar.instagram.startsWith('http') ? ayarlar.instagram : `https://${ayarlar.instagram}`} target="_blank" className="bg-slate-50 border px-4 py-2 rounded-xl text-slate-600">📸 Instagram</a>
               )}
               {ayarlar.goster_facebook && ayarlar.facebook && (
                <a href={ayarlar.facebook.startsWith('http') ? ayarlar.facebook : `https://${ayarlar.facebook}`} target="_blank" className="bg-slate-50 border px-4 py-2 rounded-xl text-slate-600">🔵 Facebook</a>
               )}
               {ayarlar.goster_location && ayarlar.location && (
                <a href={ayarlar.location.startsWith('http') ? ayarlar.location : `https://${ayarlar.location}`} target="_blank" className="bg-slate-50 border px-4 py-2 rounded-xl text-slate-600">📍 Yol Tarifi</a>
               )}
            </div>
            
            {/* Adres Bölümü */}
            {ayarlar.goster_adress && ayarlar.adress && (
              <div className="border-t border-slate-100 pt-4 mt-2">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Adresimiz</p>
                <p className="text-xs font-bold text-slate-600">{ayarlar.adress}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* POP-UP MODAL ALANI */}
      {seciliDetayUrun && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 transition-opacity" 
          onClick={() => setSeciliDetayUrun(null)}
        >
          <div 
            className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl relative border border-slate-100 max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()} // Modal içine tıklayınca kapanmasını önler
          >
            {/* Kapatma Butonu */}
            <button 
              onClick={() => setSeciliDetayUrun(null)}
              className="absolute top-3 right-3 bg-white/80 backdrop-blur-md w-8 h-8 rounded-full flex items-center justify-center text-slate-700 shadow-md hover:bg-slate-100 transition-colors z-10 font-bold text-sm"
            >
              ✕
            </button>

            {/* Ürün Görseli */}
            <div className="w-full h-56 bg-slate-50 relative shrink-0 border-b border-slate-100">
              {seciliDetayUrun.resim_url ? (
                <img src={seciliDetayUrun.resim_url} alt={seciliDetayUrun.ad} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-5xl">🍽️</div>
              )}
            </div>

            {/* Ürün Bilgileri (Kaydırılabilir içerik alanı) */}
            <div className="p-6 overflow-y-auto space-y-4">
              <div className="flex justify-between items-start gap-4">
                <h3 className="text-lg font-black text-slate-900 uppercase tracking-wide leading-tight">{seciliDetayUrun.ad}</h3>
                <span className="font-mono text-base font-black text-amber-600 shrink-0 bg-amber-50 px-3 py-1 rounded-xl border border-amber-100">{seciliDetayUrun.fiyat} TL</span>
              </div>

              {seciliDetayUrun.aciklama && (
                <p className="text-xs text-slate-500 font-semibold leading-relaxed border-t border-slate-50 pt-3">{seciliDetayUrun.aciklama}</p>
              )}

              {!seciliDetayUrun.stokta && (
                <div className="bg-red-50 border border-red-100 rounded-xl p-3 text-center mt-2">
                  <span className="text-red-700 font-black text-[10px] uppercase tracking-wider block">
                    BU ÜRÜN GEÇİCİ OLARAK SEVİS DIŞIDIR
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}