'use client';
import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import { supabase, getRestoranBySlug } from '@/lib/supabase';
import { translateBatch, TargetLang } from '@/lib/translate';
import { getDizayn, Dizayn } from '@/lib/dizayn';

type Dil = 'tr' | 'en' | 'ar' | 'ru';

const DIL_BAYRAKLARI: Record<Dil, string> = {
  tr: '🇹🇷',
  en: '🇬🇧',
  ar: '🇸🇦',
  ru: '🇷🇺',
};

const DIL_ADLARI: Record<Dil, string> = {
  tr: 'Türkçe',
  en: 'English',
  ar: 'العربية',
  ru: 'Русский',
};

const UI: Record<Dil, {
  yukleniyor: string;
  tumu: string;
  iletisim: string;
  webSitesi: string;
  instagram: string;
  facebook: string;
  yolTarifi: string;
  adresimiz: string;
  aciklama: string;
  tukendi: string;
  urunTukendi: string;
  anlayisTesekkur: string;
  dilDegistir: string;
  googleYorum: string;
  bulunamadi: string;
  anlasmaDoldu: string;
  anlasmaDolduMetin: string;
}> = {
  tr: {
    yukleniyor: 'Menü Yükleniyor',
    tumu: 'TÜMÜ',
    iletisim: 'İletişim & Sosyal Medya',
    webSitesi: '🌐 Web Sitesi',
    googleYorum: '⭐ Google Yorumlar',
    instagram: '📸 Instagram',
    facebook: '🔵 Facebook',
    yolTarifi: '📍 Yol Tarifi',
    adresimiz: 'Adresimiz',
    aciklama: 'Açıklama',
    tukendi: 'Tükendi',
    urunTukendi: 'Bu ürün geçici olarak tükendi',
    anlayisTesekkur: 'Anlayışınız için teşekkür ederiz',
    dilDegistir: 'Dil Seçin',
    bulunamadi: 'Restoran bulunamadı',
    anlasmaDoldu: 'Anlaşma Süresi Dolmuş',
    anlasmaDolduMetin: 'Bu restoranın anlaşma süresi sona ermiştir. Menü şu anda görüntülenemiyor.',
  },
  en: {
    yukleniyor: 'Loading Menu',
    tumu: 'ALL',
    iletisim: 'Contact & Social Media',
    webSitesi: '🌐 Website',
    googleYorum: '⭐ Google Reviews',
    instagram: '📸 Instagram',
    facebook: '🔵 Facebook',
    yolTarifi: '📍 Directions',
    adresimiz: 'Our Address',
    aciklama: 'Description',
    tukendi: 'Sold Out',
    urunTukendi: 'This item is temporarily unavailable',
    anlayisTesekkur: 'Thank you for your understanding',
    dilDegistir: 'Select Language',
    bulunamadi: 'Restaurant not found',
    anlasmaDoldu: 'Contract Expired',
    anlasmaDolduMetin: "This restaurant's contract has expired. The menu is currently unavailable.",
  },
  ar: {
    yukleniyor: 'جارٍ تحميل القائمة',
    tumu: 'الكل',
    iletisim: 'التواصل الاجتماعي',
    webSitesi: '🌐 الموقع الإلكتروني',
    googleYorum: '⭐ تقييمات جوجل',
    instagram: '📸 انستغرام',
    facebook: '🔵 فيسبوك',
    yolTarifi: '📍 الاتجاهات',
    adresimiz: 'عنواننا',
    aciklama: 'الوصف',
    tukendi: 'نفذ من المخزون',
    urunTukendi: 'هذا المنتج غير متوفر مؤقتاً',
    anlayisTesekkur: 'شكراً لتفهمكم',
    dilDegistir: 'اختر اللغة',
    bulunamadi: 'المطعم غير موجود',
    anlasmaDoldu: 'انتهت صلاحية العقد',
    anlasmaDolduMetin: 'انتهت صلاحية عقد هذا المطعم. القائمة غير متاحة حالياً.',
  },
  ru: {
    yukleniyor: 'Загрузка меню',
    tumu: 'ВСЕ',
    iletisim: 'Контакты и соцсети',
    webSitesi: '🌐 Веб-сайт',
    googleYorum: '⭐ Отзывы Google',
    instagram: '📸 Instagram',
    facebook: '🔵 Facebook',
    yolTarifi: '📍 Маршрут',
    adresimiz: 'Наш адрес',
    aciklama: 'Описание',
    tukendi: 'Нет в наличии',
    urunTukendi: 'Этот товар временно отсутствует',
    anlayisTesekkur: 'Спасибо за понимание',
    dilDegistir: 'Выбрать язык',
    bulunamadi: 'Ресторан не найден',
    anlasmaDoldu: 'Срок действия контракта истёк',
    anlasmaDolduMetin: 'Срок действия контракта этого ресторана истёк. Меню в настоящее время недоступно.',
  },
};

export default function MusteriMenusu() {
  const params = useParams();
  const slug = params.slug as string;

  const [restoranId, setRestoranId] = useState<string | null>(null);
  const [restoranAd, setRestoranAd] = useState('');
  const [restoranBulunamadi, setRestoranBulunamadi] = useState(false);
  const [anlasmaBitis, setAnlasmaBitis] = useState<string | null>(null);
  const [anlasmaSurresiDoldu, setAnlasmaSurresiDoldu] = useState(false);
  const [ayarlarYuklendi, setAyarlarYuklendi] = useState(false);

  const [urunler, setUrunler] = useState<any[]>([]);
  const [kategoriler, setKategoriler] = useState<any[]>([]);
  const [aktifKategori, setAktifKategori] = useState('TÜMÜ');
  const [ayarlar, setAyarlar] = useState<any>(null);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [seciliDetayUrun, setSeciliDetayUrun] = useState<any | null>(null);

  const [dil, setDil] = useState<Dil>('tr');
  const [dilAcik, setDilAcik] = useState(false);
  const [dizayn, setDizayn] = useState<Dizayn>(getDizayn('siyah'));
  const [cevrilenAdlar, setCevrilenAdlar] = useState<Map<string, string>>(new Map());
  const [cevrilenAciklamalar, setCevrilenAciklamalar] = useState<Map<string, string>>(new Map());
  const [cevrilenKategoriler, setCevrilenKategoriler] = useState<Map<string, string>>(new Map());
  const [cevrilenAyarlar, setCevrilenAyarlar] = useState<{ baslik: string; metin: string }>({ baslik: '', metin: '' });
  const [ceviriYukleniyor, setCeviriYukleniyor] = useState(false);

  const kategoriScrollRef = useRef<HTMLDivElement>(null);
  const [sagaKaydirilabilir, setSagaKaydirilabilir] = useState(true);

  const t = UI[dil];

  useEffect(() => {
    const kayitli = localStorage.getItem('menu_dil') as Dil;
    if (kayitli === 'en' || kayitli === 'ar' || kayitli === 'ru' || kayitli === 'tr') setDil(kayitli);
  }, []);

  useEffect(() => {
    localStorage.setItem('menu_dil', dil);
  }, [dil]);

  useEffect(() => {
    if (!dilAcik) return;
    const handleClick = () => setDilAcik(false);
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [dilAcik]);

  useEffect(() => {
    const el = kategoriScrollRef.current;
    if (!el) return;
    const kontrol = () => setSagaKaydirilabilir(el.scrollWidth > el.clientWidth + 2);
    const timer = setTimeout(kontrol, 100);
    el.addEventListener('scroll', kontrol, { passive: true });
    const resizeObserver = new ResizeObserver(kontrol);
    resizeObserver.observe(el);
    return () => {
      clearTimeout(timer);
      el.removeEventListener('scroll', kontrol);
      resizeObserver.disconnect();
    };
  }, [kategoriler]);

  const urunAdiniGoster = (urun: any): string => {
    if (dil !== 'tr') {
      const cevrilen = cevrilenAdlar.get(urun.ad);
      if (cevrilen) return cevrilen;
    }
    return urun.ad;
  };

  const urunAciklamasiniGoster = (urun: any): string => {
    if (!urun.aciklama) return '';
    if (dil !== 'tr') {
      const cevrilen = cevrilenAciklamalar.get(urun.aciklama);
      if (cevrilen) return cevrilen;
    }
    return urun.aciklama;
  };

  const kategoriAdiniGoster = (kat: any): string => {
    if (dil !== 'tr') {
      const cevrilen = cevrilenKategoriler.get(kat.ad);
      if (cevrilen) return cevrilen;
    }
    return kat.ad;
  };

  useEffect(() => {
    if (!slug) return;
    const restoranBul = async () => {
      const { data, error } = await getRestoranBySlug(slug);
      if (error || !data) {
        setRestoranBulunamadi(true);
        setYukleniyor(false);
        return;
      }

      if (data.anlasma_bitis) {
        const bitisTarihi = new Date(data.anlasma_bitis);
        const simdi = new Date();
        if (bitisTarihi < simdi) {
          setAnlasmaSurresiDoldu(true);
          setRestoranAd(data.ad);
          setYukleniyor(false);
          return;
        }
        setAnlasmaBitis(data.anlasma_bitis);
      }

      setRestoranId(data.id);
      setRestoranAd(data.ad);
      setDizayn(getDizayn(data.dizayn));
      veriGetir(data.id);
    };
    restoranBul();
  }, [slug]);

  const veriGetir = async (rid: string) => {
    try {
      setYukleniyor(true);
      const { data: ayarData } = await supabase.from('ayarlar').select('*').eq('restoran_id', rid).single();
      if (ayarData) {
        setAyarlar(ayarData);
        setAyarlarYuklendi(true);
      } else {
        setAyarlarYuklendi(true);
      }

      const { data: katData } = await supabase.from('kategoriler').select('*').eq('restoran_id', rid).order('sira', { ascending: true });
      if (katData) setKategoriler(katData);

      const { data: urunData } = await supabase.from('urunler').select('*').eq('restoran_id', rid).order('sira', { ascending: true });
      if (urunData) {
        const stoktaOlanUrunler = urunData.filter((urun: any) =>
          urun.stokta !== false && urun.stokta_var !== false
        );
        setUrunler(stoktaOlanUrunler);
      }
    } catch (error) {
    } finally {
      setYukleniyor(false);
    }
  };

  const celevrir = useCallback(async () => {
    if (dil === 'tr') return;
    setCeviriYukleniyor(true);
    const urunAdlari = urunler.map(u => u.ad).filter(Boolean);
    const urunAciklamalari = urunler.map(u => u.aciklama).filter(Boolean);
    const kategoriAdlari = kategoriler.map(k => k.ad).filter(Boolean);
    const hosgeldinizMetinleri = [ayarlar?.hosgeldiniz_baslik, ayarlar?.hosgeldiniz_metin].filter(Boolean);
    const tumMetinler = [...new Set([...urunAdlari, ...urunAciklamalari, ...kategoriAdlari, ...hosgeldinizMetinleri])];
    const targetLang: TargetLang = dil === 'en' ? 'en' : dil === 'ar' ? 'ar' : 'ru';
    const cevrilmis = await translateBatch(tumMetinler, targetLang);
    const yeniAdlar = new Map<string, string>();
    const yeniAciklamalar = new Map<string, string>();
    const yeniKategoriler = new Map<string, string>();
    for (const [orijinal, cevrilen] of cevrilmis) {
      if (urunAdlari.includes(orijinal)) yeniAdlar.set(orijinal, cevrilen);
      if (urunAciklamalari.includes(orijinal)) yeniAciklamalar.set(orijinal, cevrilen);
      if (kategoriAdlari.includes(orijinal)) yeniKategoriler.set(orijinal, cevrilen);
    }
    setCevrilenAdlar(yeniAdlar);
    setCevrilenAciklamalar(yeniAciklamalar);
    setCevrilenKategoriler(yeniKategoriler);
    if (ayarlar?.hosgeldiniz_baslik) {
      const baslik = cevrilmis.get(ayarlar.hosgeldiniz_baslik) || ayarlar.hosgeldiniz_baslik;
      const metin = ayarlar.hosgeldiniz_metin ? (cevrilmis.get(ayarlar.hosgeldiniz_metin) || ayarlar.hosgeldiniz_metin) : '';
      setCevrilenAyarlar({ baslik, metin });
    }
    setCeviriYukleniyor(false);
  }, [dil, urunler, kategoriler, ayarlar]);

  useEffect(() => {
    if (dil !== 'tr' && urunler.length > 0 && kategoriler.length > 0) celevrir();
  }, [dil, urunler, kategoriler, celevrir]);

  const dilSec = (yeniDil: Dil) => {
    setDil(yeniDil);
    setDilAcik(false);
  };

  const aktifKategoriTr = (displayAd: string): string => {
    if (dil !== 'tr') {
      for (const [tr, translated] of cevrilenKategoriler) {
        if (translated === displayAd) return tr;
      }
    }
    return displayAd;
  };

  const UrunKarti = ({ urun, index }: { urun: any; index?: number }) => (
    <div
      onClick={() => setSeciliDetayUrun(urun)}
      className={`group rounded-2xl border overflow-hidden cursor-pointer transition-all duration-300 card-glow animate-fade-in-up font-body ${
        !urun.stokta ? 'opacity-50' : ''
      }`}
      style={{ 
        animationDelay: `${(index || 0) * 0.05}s`, 
        opacity: 0,
        backgroundColor: dizayn.bgCard,
        borderColor: dizayn.border,
      }}
    >
      <div className="flex gap-4 p-4">
        <div className="w-24 h-24 rounded-xl overflow-hidden flex-shrink-0 img-circle-shadow relative">
          {urun.resim_url ? (
            <Image src={urun.resim_url} alt={urun.ad} fill className="object-cover transition-transform duration-500 group-hover:scale-110" sizes="96px" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-3xl" style={{ backgroundColor: dizayn.bgCard }}>🍽️</div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        </div>
        <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
          <div>
            <h4 className="font-heading font-bold text-base truncate leading-tight" style={{ color: dizayn.text }}>{urunAdiniGoster(urun)}</h4>
            {urun.aciklama && (
              <p className="text-xs font-medium line-clamp-2 mt-1.5 leading-relaxed" style={{ color: dizayn.textMuted }}>{urunAciklamasiniGoster(urun)}</p>
            )}
          </div>
          <div className="flex items-center justify-between mt-2">
            <span className="font-heading font-bold text-lg" style={{ color: dizayn.gold }}>{urun.fiyat} <span className="text-xs" style={{ color: `${dizayn.gold}99` }}>TL</span></span>
            {!urun.stokta && (
              <span className="text-[9px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider" style={{ color: '#ef4444', backgroundColor: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}>
                {t.tukendi}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (restoranBulunamadi) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0d0d0d]">
        <div className="text-center space-y-4">
          <p className="text-6xl">🍽️</p>
          <p className="font-heading text-neutral-400 text-lg">{t.bulunamadi}</p>
        </div>
      </div>
    );
  }

  if (anlasmaSurresiDoldu) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0d0d0d]">
        <div className="text-center space-y-6 max-w-sm mx-auto px-4">
          <div className="w-20 h-20 mx-auto rounded-full bg-red-950/30 border border-red-900/50 flex items-center justify-center">
            <span className="text-4xl">⏰</span>
          </div>
          <div className="space-y-2">
            <h1 className="font-heading text-xl font-bold text-white">{t.anlasmaDoldu}</h1>
            <p className="text-sm text-neutral-400 leading-relaxed">{t.anlasmaDolduMetin}</p>
          </div>
          <div className="bg-dark-card border border-dark-border rounded-2xl p-4">
            <p className="text-[10px] text-gold/50 font-bold uppercase tracking-wider">{restoranAd}</p>
          </div>
        </div>
      </div>
    );
  }

  if (yukleniyor) {
    return (
      <div className="min-h-screen flex items-center justify-center font-body" style={{ backgroundColor: dizayn.bg }}>
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-2 border-t rounded-full animate-spin mx-auto" style={{ borderColor: `${dizayn.gold}30`, borderTopColor: dizayn.gold }} />
          <p className="font-heading text-sm tracking-widest uppercase" style={{ color: `${dizayn.gold}99` }}>{t.yukleniyor}</p>
        </div>
      </div>
    );
  }

  const anlasmaKalanGun = anlasmaBitis ? Math.ceil((new Date(anlasmaBitis).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)) : -1;

  return (
    <div className="min-h-screen text-neutral-200 pb-24 transition-all font-body" style={{ backgroundColor: dizayn.bg, color: dizayn.text }}>
      {anlasmaBitis && anlasmaKalanGun <= 30 && anlasmaKalanGun > 0 && (
        <div className="bg-orange-950/50 border-b border-orange-900/50 px-4 py-2 text-center">
          <p className="text-[10px] font-bold text-orange-400 uppercase tracking-wider">
            ⚠️ Anlaşma süresi {anlasmaKalanGun} gün sonra doluyor
          </p>
        </div>
      )}
      <header className="relative pt-12 pb-8 text-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b" style={{ backgroundImage: `linear-gradient(to bottom, ${dizayn.goldBg}, transparent)` }} />
        <div className="relative z-10 space-y-4">
          <div className="absolute top-4 right-4 z-20">
            <div className="relative">
              <button
                onClick={(e) => { e.stopPropagation(); setDilAcik(!dilAcik); }}
                disabled={ceviriYukleniyor}
                className={`backdrop-blur-sm px-3 py-1.5 rounded-xl text-[11px] font-bold uppercase tracking-wider transition-all duration-300 flex items-center gap-1.5 disabled:opacity-50 ${dizayn.dilBtn}`}
              >
                {ceviriYukleniyor ? (
                  <span className="w-3 h-3 border-2 border-gold/30 border-t-gold rounded-full animate-spin" />
                ) : (
                  <span className="text-sm">{DIL_BAYRAKLARI[dil === 'tr' ? 'en' : dil]}</span>
                )}
                {dil === 'tr' ? 'English' : DIL_ADLARI[dil]}
              </button>
              {dilAcik && (
                <div className="absolute top-full right-0 mt-1 rounded-xl shadow-xl overflow-hidden min-w-[140px] z-50 border" style={{ backgroundColor: dizayn.bgCard, borderColor: dizayn.border }}>
                  {(Object.keys(DIL_ADLARI) as Dil[]).map((d) => (
                    <button
                      key={d}
                      onClick={() => dilSec(d)}
                      className={`w-full px-3 py-2 text-left text-[11px] font-bold uppercase tracking-wider flex items-center gap-2 transition-all ${
                        dil === d
                          ? 'text-white'
                          : `hover:${dizayn.dilBtnHover}`
                      }`}
                      style={dil === d ? { backgroundColor: dizayn.goldBg, color: dizayn.gold } : { color: dizayn.textMuted }}
                    >
                      <span className="text-sm">{DIL_BAYRAKLARI[d]}</span>
                      {DIL_ADLARI[d]}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          {ayarlar?.logo_url && (
            <div className="w-28 h-28 mx-auto rounded-2xl overflow-hidden relative bg-white/10 backdrop-blur-sm" style={{ boxShadow: `0 4px 24px ${dizayn.goldBg}` }}>
              <Image src={ayarlar.logo_url} alt="Logo" fill className="object-contain p-2" sizes="112px" />
            </div>
          )}
          <div>
            <h1 className="font-heading text-3xl font-bold tracking-wide" style={{ color: dizayn.text }}>
              {ayarlar?.restoran_adi || 'Menu'}
            </h1>
            {ayarlar?.alt_baslik && (
              <p className="text-[11px] font-medium uppercase tracking-[0.3em] mt-2" style={{ color: `${dizayn.gold}99` }}>{ayarlar.alt_baslik}</p>
            )}
          </div>
        </div>
        <div className="w-32 mx-auto mt-6" style={{ borderBottom: `2px solid ${dizayn.gold}30` }} />
      </header>

      <div className="max-w-2xl mx-auto px-4 space-y-8 font-body">
        {ayarlar?.hosgeldiniz_baslik && (
          <div className="relative rounded-2xl p-6 overflow-hidden animate-fade-in-up animate-delay-100 border" style={{ backgroundColor: dizayn.bgCard, borderColor: dizayn.border }}>
            <div className="absolute top-0 right-0 w-32 h-32 rounded-full blur-3xl" style={{ backgroundColor: dizayn.goldBg }} />
            <div className="relative z-10">
              <h3 className="font-heading text-xl font-bold mb-2" style={{ color: dizayn.text }}>
                {dil !== 'tr' && cevrilenAyarlar.baslik ? cevrilenAyarlar.baslik : ayarlar.hosgeldiniz_baslik}
              </h3>
              <p className="text-xs leading-relaxed font-medium" style={{ color: dizayn.textMuted }}>
                {dil !== 'tr' && cevrilenAyarlar.metin ? cevrilenAyarlar.metin : ayarlar.hosgeldiniz_metin}
              </p>
            </div>
          </div>
        )}

        <div className="relative animate-fade-in-up animate-delay-200">
          <div ref={kategoriScrollRef} className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
            <button
              onClick={() => setAktifKategori('TÜMÜ')}
              className="px-5 py-2.5 rounded-xl text-[11px] font-bold uppercase tracking-wider transition-all duration-300 shrink-0 border font-body"
              style={aktifKategori === 'TÜMÜ'
                ? { backgroundColor: dizayn.gold, borderColor: dizayn.gold, color: dizayn.bg }
                : { backgroundColor: dizayn.bgCard, borderColor: dizayn.border, color: dizayn.textMuted }
              }
            >
              {t.tumu}
            </button>
            {kategoriler.filter(k => k.ad !== 'DİĞER').sort((a, b) => (a.sira || 0) - (b.sira || 0)).map(k => (
              <button
                key={k.id}
                onClick={() => setAktifKategori(kategoriAdiniGoster(k))}
                className="px-5 py-2.5 rounded-xl text-[11px] font-bold uppercase tracking-wider transition-all duration-300 shrink-0 border font-body"
                style={aktifKategori === kategoriAdiniGoster(k)
                  ? { backgroundColor: dizayn.gold, borderColor: dizayn.gold, color: dizayn.bg }
                  : { backgroundColor: dizayn.bgCard, borderColor: dizayn.border, color: dizayn.textMuted }
                }
              >
                {kategoriAdiniGoster(k)}
              </button>
            ))}
          </div>
          {sagaKaydirilabilir && (
            <div className="absolute right-0 top-0 bottom-2 w-20 flex items-center justify-end pointer-events-none">
              <div className="absolute inset-y-0 right-0 w-16 bg-gradient-to-l to-transparent" style={{ backgroundImage: `linear-gradient(to left, ${dizayn.bg}, transparent)` }} />
              <div className="relative z-10 w-8 h-8 rounded-full border flex items-center justify-center mr-1 animate-scroll-hint" style={{ backgroundColor: dizayn.goldBg, borderColor: dizayn.goldBorder }}>
                <span className="text-base font-black leading-none" style={{ color: dizayn.gold }}>›</span>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-10">
          {aktifKategori === 'TÜMÜ' ? (
            [...kategoriler]
              .filter(k => k.ad !== 'DİĞER')
              .sort((a, b) => (a.sira || 0) - (b.sira || 0))
              .map((kat) => {
                const kategoriUrunleri = urunler
                  .filter((u) => u.katagori?.trim().toLocaleLowerCase('tr-TR') === kat.ad?.trim().toLocaleLowerCase('tr-TR'))
                  .sort((a, b) => (a.sira || 0) - (b.sira || 0));
                if (kategoriUrunleri.length === 0) return null;
                return (
                  <div key={kat.id} className="space-y-4 animate-fade-in-up">
                    <div className="flex items-center gap-4">
                      <div className="w-1 h-6 rounded-full" style={{ backgroundColor: dizayn.gold }} />
                      <h2 className="font-heading text-xl font-bold tracking-wide" style={{ color: dizayn.text }}>{kategoriAdiniGoster(kat)}</h2>
                      <div className="flex-1" style={{ borderBottom: `1px solid ${dizayn.gold}30` }} />
                    </div>
                    <div className="space-y-3">
                      {kategoriUrunleri.map((urun, idx) => (
                        <UrunKarti key={urun.id} urun={urun} index={idx} />
                      ))}
                    </div>
                  </div>
                );
              })
          ) : (
            <div className="space-y-3">
              {urunler
                .filter(u => {
                  const trKat = aktifKategoriTr(aktifKategori);
                  return u.katagori?.trim().toLocaleLowerCase('tr-TR') === trKat.trim().toLocaleLowerCase('tr-TR');
                })
                .sort((a, b) => (a.sira || 0) - (b.sira || 0))
                .map((urun, idx) => <UrunKarti key={urun.id} urun={urun} index={idx} />)}
            </div>
          )}
        </div>

        {ayarlar && (
          <div className="rounded-2xl p-6 text-center space-y-4 animate-fade-in-up border font-body" style={{ backgroundColor: dizayn.bgCard, borderColor: dizayn.border }}>
            <div className="w-16 mx-auto" style={{ borderBottom: `2px solid ${dizayn.gold}30` }} />
            <p className="text-[9px] font-bold uppercase tracking-[0.4em]" style={{ color: `${dizayn.gold}99` }}>{t.iletisim}</p>
            <div className="flex flex-wrap justify-center gap-2">
              {ayarlar.goster_website && ayarlar.website && (
                <a href={ayarlar.website.startsWith('http') ? ayarlar.website : `https://${ayarlar.website}`} target="_blank"
                  className="border px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-300"
                  style={{ borderColor: dizayn.border, color: dizayn.textAlt }}>
                  {t.webSitesi}
                </a>
              )}
              {ayarlar.goster_instagram && ayarlar.instagram && (
                <a href={ayarlar.instagram.startsWith('http') ? ayarlar.instagram : `https://${ayarlar.instagram}`} target="_blank"
                  className="border px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-300"
                  style={{ borderColor: dizayn.border, color: dizayn.textAlt }}>
                  {t.instagram}
                </a>
              )}
              {ayarlar.goster_facebook && ayarlar.facebook && (
                <a href={ayarlar.facebook.startsWith('http') ? ayarlar.facebook : `https://${ayarlar.facebook}`} target="_blank"
                  className="border px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-300"
                  style={{ borderColor: dizayn.border, color: dizayn.textAlt }}>
                  {t.facebook}
                </a>
              )}
              {ayarlar.goster_location && ayarlar.location && (
                <a href={ayarlar.location.startsWith('http') ? ayarlar.location : `https://${ayarlar.location}`} target="_blank"
                  className="border px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-300"
                  style={{ borderColor: dizayn.border, color: dizayn.textAlt }}>
                  {t.yolTarifi}
                </a>
              )}
              {ayarlar.goster_google_yorum && ayarlar.google_yorum_url && (
                <a href={ayarlar.google_yorum_url.startsWith('http') ? ayarlar.google_yorum_url : `https://${ayarlar.google_yorum_url}`} target="_blank"
                  className="border px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-300"
                  style={{ borderColor: dizayn.border, color: dizayn.textAlt }}>
                  {t.googleYorum}
                </a>
              )}
            </div>
            {ayarlar.goster_adress && ayarlar.adress && (
              <div className="border-t pt-4" style={{ borderColor: dizayn.border }}>
                <p className="text-[9px] font-bold uppercase tracking-[0.3em] mb-1" style={{ color: `${dizayn.gold}80` }}>{t.adresimiz}</p>
                <p className="text-xs font-medium" style={{ color: dizayn.textMuted }}>{ayarlar.adress}</p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="text-center py-6 pb-8">
        <a href="mailto:cinarcikofficial@gmail.com" className="text-[9px] font-bold uppercase tracking-[0.3em] transition-colors hover:underline" style={{ color: dizayn.textMuted }}>
          &copy; 2026 - Designed by Kaplan
        </a>
      </div>

      {seciliDetayUrun && (
        <div
          className="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-end sm:items-center justify-center z-[9999] transition-opacity"
          onClick={() => setSeciliDetayUrun(null)}
        >
          <div
            className="border-t sm:border sm:rounded-3xl max-w-lg w-full overflow-hidden relative flex flex-col max-h-[90vh] animate-fade-in-up font-body"
            style={{ backgroundColor: dizayn.modalBg, borderColor: dizayn.modalBorder }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSeciliDetayUrun(null)}
              className="absolute top-4 right-4 backdrop-blur-sm w-10 h-10 rounded-full flex items-center justify-center transition-all z-20 border"
              style={{ backgroundColor: `${dizayn.bgCard}cc`, borderColor: dizayn.border, color: dizayn.textMuted }}
            >
              ✕
            </button>
            <div className="w-full h-[45vh] relative shrink-0 overflow-hidden" style={{ backgroundColor: dizayn.bgCard }}>
              {seciliDetayUrun.resim_url ? (
                <>
                  <Image src={seciliDetayUrun.resim_url} alt={seciliDetayUrun.ad} fill className="object-cover" sizes="(max-width: 768px) 100vw, 600px" />
                  <div className="absolute inset-0 bg-gradient-to-t via-transparent to-transparent" style={{ backgroundImage: `linear-gradient(to top, ${dizayn.modalBg}, transparent)` }} />
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-7xl">🍽️</div>
              )}
            </div>
            <div className="p-6 sm:p-8 space-y-5 -mt-12 relative z-10">
              <div className="flex justify-between items-start gap-4">
                <h3 className="font-heading text-2xl sm:text-3xl font-bold leading-tight" style={{ color: dizayn.text }}>{urunAdiniGoster(seciliDetayUrun)}</h3>
                <span className="font-heading text-xl font-bold shrink-0 border px-4 py-2 rounded-xl" style={{ color: dizayn.gold, backgroundColor: dizayn.goldBg, borderColor: dizayn.goldBorder }}>
                  {seciliDetayUrun.fiyat} <span className="text-xs" style={{ color: `${dizayn.gold}99` }}>TL</span>
                </span>
              </div>
              {seciliDetayUrun.aciklama && (
                <div className="rounded-xl p-4 border" style={{ backgroundColor: dizayn.bgCard, borderColor: dizayn.border }}>
                  <p className="text-xs uppercase tracking-widest font-bold mb-1.5" style={{ color: `${dizayn.gold}80` }}>{t.aciklama}</p>
                  <p className="text-sm leading-relaxed" style={{ color: dizayn.textAlt }}>{urunAciklamasiniGoster(seciliDetayUrun)}</p>
                </div>
              )}
              {!seciliDetayUrun.stokta && (
                <div className="rounded-xl p-4 text-center" style={{ backgroundColor: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}>
                  <span className="font-bold text-xs uppercase tracking-widest" style={{ color: '#ef4444' }}>{t.urunTukendi}</span>
                  <span className="text-[10px] mt-1 block" style={{ color: 'rgba(239,68,68,0.6)' }}>{t.anlayisTesekkur}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
