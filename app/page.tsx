'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

export default function AnaSayfa() {
  const router = useRouter();
  const [restoranlar, setRestoranlar] = useState<any[]>([]);
  const [yukleniyor, setYukleniyor] = useState(true);

  useEffect(() => {
    const restoranlariGetir = async () => {
      const { data } = await supabase
        .from('restoranlar')
        .select('id, ad, slug, logo_url, alt_baslik, vitrin')
        .eq('aktif', true)
        .order('ad', { ascending: true });
      if (data) {
        const vitrinRestoran = data.find(r => r.vitrin === true);
        if (vitrinRestoran) {
          router.replace(`/${vitrinRestoran.slug}`);
          return;
        }
        setRestoranlar(data);
      }
      setYukleniyor(false);
    };
    restoranlariGetir();
  }, [router]);

  if (yukleniyor) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0d0d0d]">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-2 border-gold/30 border-t-gold rounded-full animate-spin mx-auto" />
          <p className="font-heading text-gold/70 text-sm tracking-widest uppercase">Yükleniyor</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0d0d0d] text-neutral-200">
      <header className="relative pt-16 pb-12 text-center">
        <div className="absolute inset-0 bg-gradient-to-b from-gold/5 to-transparent" />
        <div className="relative z-10 space-y-4">
          <h1 className="font-heading text-4xl font-bold text-white tracking-wide">Menüler</h1>
          <p className="text-[11px] text-gold/70 font-medium uppercase tracking-[0.3em]">Bir restoran seçin</p>
        </div>
        <div className="gold-underline w-32 mx-auto mt-8" />
      </header>

      <div className="max-w-2xl mx-auto px-4 pb-12">
        {restoranlar.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-6xl mb-4">🍽️</p>
            <p className="text-neutral-500 font-medium">Henüz restoran eklenmemiş</p>
          </div>
        ) : (
          <div className="space-y-4">
            {restoranlar.map((r) => (
              <Link
                key={r.id}
                href={`/${r.slug}`}
                className="group flex items-center gap-4 bg-dark-card border border-dark-border rounded-2xl p-5 transition-all duration-300 hover:border-gold/30 card-glow"
              >
                {r.logo_url ? (
                  <div className="w-16 h-16 rounded-full overflow-hidden flex-shrink-0 img-circle-shadow">
                    <img src={r.logo_url} alt={r.ad} className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <div className="w-16 h-16 rounded-full bg-dark-surface flex items-center justify-center text-2xl flex-shrink-0">
                    🍽️
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h2 className="font-heading text-lg font-bold text-white truncate group-hover:text-gold transition-colors">{r.ad}</h2>
                  {r.alt_baslik && (
                    <p className="text-[10px] text-neutral-500 font-medium uppercase tracking-wider mt-0.5 truncate">{r.alt_baslik}</p>
                  )}
                </div>
                <span className="text-gold/40 group-hover:text-gold transition-colors text-lg">›</span>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="text-center py-6 pb-8">
        <a href="mailto:cinarcikofficial@gmail.com" className="text-[9px] font-bold uppercase tracking-[0.3em] text-neutral-500 transition-colors hover:text-gold hover:underline">
          &copy; 2026 - Designed by Kaplan
        </a>
      </div>
    </div>
  );
}
