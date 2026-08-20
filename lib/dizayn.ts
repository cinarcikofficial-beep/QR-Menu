export type DizaynTuru = 'siyah' | 'krem' | 'yesil' | 'lacivert' | 'bordo';

export type Dizayn = {
  ad: string;
  tur: DizaynTuru;
  onizleme: string;
  bg: string;
  bgHeader: string;
  bgCard: string;
  border: string;
  borderCard: string;
  text: string;
  textAlt: string;
  textMuted: string;
  gold: string;
  goldBg: string;
  goldBorder: string;
  btnActive: string;
  btnPassive: string;
  kategoriAktif: string;
  kategoriPasif: string;
  fiyatBg: string;
  modalBg: string;
  modalBorder: string;
  dilBtn: string;
  dilBtnHover: string;
  scrollbar: string;
  gradientFrom: string;
};

export const DIZAYNLAR: Record<DizaynTuru, Dizayn> = {
  siyah: {
    ad: 'Siyah & Altın',
    tur: 'siyah',
    onizleme: '⚫',
    bg: '#0d0d0d',
    bgHeader: 'from-gold/5 to-transparent',
    bgCard: '#141414',
    border: '#262626',
    borderCard: '#262626',
    text: '#fafafa',
    textAlt: '#d4d4d4',
    textMuted: '#737373',
    gold: '#c8a44e',
    goldBg: 'rgba(200,164,78,0.1)',
    goldBorder: 'rgba(200,164,78,0.2)',
    btnActive: '#c8a44e',
    btnPassive: '#1a1a1a',
    kategoriAktif: 'bg-gold border-gold text-dark',
    kategoriPasif: 'bg-dark-card border-dark-border text-neutral-400 hover:border-gold/30 hover:text-gold',
    fiyatBg: 'rgba(200,164,78,0.1)',
    modalBg: '#141414',
    modalBorder: '#262626',
    dilBtn: 'bg-dark-card/80 backdrop-blur-sm border border-dark-border hover:border-gold/30 text-neutral-400 hover:text-gold',
    dilBtnHover: 'hover:bg-dark-surface hover:text-gold',
    scrollbar: '#c8a44e',
    gradientFrom: 'from-gold/5',
  },
  krem: {
    ad: 'Krem & Kahve',
    tur: 'krem',
    onizleme: '🟤',
    bg: '#faf7f2',
    bgHeader: 'from-amber-100/50 to-transparent',
    bgCard: '#ffffff',
    border: '#e8e0d4',
    borderCard: '#e8e0d4',
    text: '#292524',
    textAlt: '#44403c',
    textMuted: '#a8a29e',
    gold: '#92400e',
    goldBg: 'rgba(146,64,14,0.08)',
    goldBorder: 'rgba(146,64,14,0.15)',
    btnActive: '#92400e',
    btnPassive: '#f5f0e8',
    kategoriAktif: 'bg-amber-800 border-amber-800 text-white',
    kategoriPasif: 'bg-white border-stone-200 text-stone-500 hover:border-amber-400 hover:text-amber-800',
    fiyatBg: 'rgba(146,64,14,0.08)',
    modalBg: '#ffffff',
    modalBorder: '#e8e0d4',
    dilBtn: 'bg-white/80 backdrop-blur-sm border border-stone-200 hover:border-amber-400 text-stone-500 hover:text-amber-800',
    dilBtnHover: 'hover:bg-amber-50 hover:text-amber-800',
    scrollbar: '#92400e',
    gradientFrom: 'from-amber-100/50',
  },
  yesil: {
    ad: 'Yeşil & Beyaz',
    tur: 'yesil',
    onizleme: '🟢',
    bg: '#f8faf8',
    bgHeader: 'from-emerald-100/40 to-transparent',
    bgCard: '#ffffff',
    border: '#d1e7d1',
    borderCard: '#d1e7d1',
    text: '#1a2e1a',
    textAlt: '#2d4a2d',
    textMuted: '#7cb07c',
    gold: '#166534',
    goldBg: 'rgba(22,101,52,0.08)',
    goldBorder: 'rgba(22,101,52,0.15)',
    btnActive: '#166534',
    btnPassive: '#e8f5e8',
    kategoriAktif: 'bg-emerald-700 border-emerald-700 text-white',
    kategoriPasif: 'bg-white border-emerald-200 text-emerald-600 hover:border-emerald-500 hover:text-emerald-800',
    fiyatBg: 'rgba(22,101,52,0.08)',
    modalBg: '#ffffff',
    modalBorder: '#d1e7d1',
    dilBtn: 'bg-white/80 backdrop-blur-sm border border-emerald-200 hover:border-emerald-500 text-emerald-600 hover:text-emerald-800',
    dilBtnHover: 'hover:bg-emerald-50 hover:text-emerald-800',
    scrollbar: '#166534',
    gradientFrom: 'from-emerald-100/40',
  },
  lacivert: {
    ad: 'Lacivert & Gümüş',
    tur: 'lacivert',
    onizleme: '🔵',
    bg: '#0f172a',
    bgHeader: 'from-blue-400/5 to-transparent',
    bgCard: '#1e293b',
    border: '#334155',
    borderCard: '#334155',
    text: '#f1f5f9',
    textAlt: '#cbd5e1',
    textMuted: '#64748b',
    gold: '#60a5fa',
    goldBg: 'rgba(96,165,250,0.1)',
    goldBorder: 'rgba(96,165,250,0.2)',
    btnActive: '#60a5fa',
    btnPassive: '#1e293b',
    kategoriAktif: 'bg-blue-500 border-blue-500 text-white',
    kategoriPasif: 'bg-slate-800 border-slate-700 text-slate-400 hover:border-blue-400 hover:text-blue-400',
    fiyatBg: 'rgba(96,165,250,0.1)',
    modalBg: '#1e293b',
    modalBorder: '#334155',
    dilBtn: 'bg-slate-800/80 backdrop-blur-sm border border-slate-700 hover:border-blue-400 text-slate-400 hover:text-blue-400',
    dilBtnHover: 'hover:bg-slate-700 hover:text-blue-400',
    scrollbar: '#60a5fa',
    gradientFrom: 'from-blue-400/5',
  },
  bordo: {
    ad: 'Bordo & Gold',
    tur: 'bordo',
    onizleme: '🔴',
    bg: '#1a0a0a',
    bgHeader: 'from-red-900/10 to-transparent',
    bgCard: '#2a1010',
    border: '#4a1a1a',
    borderCard: '#4a1a1a',
    text: '#fef2f2',
    textAlt: '#fca5a5',
    textMuted: '#b91c1c',
    gold: '#f59e0b',
    goldBg: 'rgba(245,158,11,0.1)',
    goldBorder: 'rgba(245,158,11,0.2)',
    btnActive: '#f59e0b',
    btnPassive: '#2a1010',
    kategoriAktif: 'bg-amber-500 border-amber-500 text-black',
    kategoriPasif: 'bg-red-950/30 border-red-900/50 text-red-300 hover:border-amber-400 hover:text-amber-400',
    fiyatBg: 'rgba(245,158,11,0.1)',
    modalBg: '#2a1010',
    modalBorder: '#4a1a1a',
    dilBtn: 'bg-red-950/50 backdrop-blur-sm border border-red-900/50 text-red-300 hover:border-amber-400 hover:text-amber-400',
    dilBtnHover: 'hover:bg-red-900/30 hover:text-amber-400',
    scrollbar: '#f59e0b',
    gradientFrom: 'from-red-900/10',
  },
};

export function getDizayn(tur: DizaynTuru | null | undefined): Dizayn {
  return DIZAYNLAR[tur || 'siyah'] || DIZAYNLAR.siyah;
}
