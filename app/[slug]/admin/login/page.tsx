'use client';
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { getRestoranBySlug } from '@/lib/supabase';

export default function AdminLogin() {
  const router = useRouter();
  const params = useParams();
  const slug = params.slug as string;

  const [sifre, setSifre] = useState('');
  const [restoranAd, setRestoranAd] = useState('');
  const [restoranBulunamadi, setRestoranBulunamadi] = useState(false);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [hata, setHata] = useState('');

  useEffect(() => {
    if (!slug) return;

    const restoranBul = async () => {
      const { data, error } = await getRestoranBySlug(slug);
      if (error || !data) {
        setRestoranBulunamadi(true);
        setYukleniyor(false);
        return;
      }
      setRestoranAd(data.ad);
      setYukleniyor(false);
    };
    restoranBul();
  }, [slug]);

  const handleGiris = async (e: React.FormEvent) => {
    e.preventDefault();
    setHata('');
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, sifre }),
      });
      const data = await res.json();

      if (data.success) {
        router.push(`/${slug}/admin`);
      } else {
        setHata('Hatalı şifre girdiniz!');
      }
    } catch {
      setHata('Bağlantı hatası!');
    }
  };

  if (restoranBulunamadi) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center space-y-4">
          <p className="text-5xl">🍽️</p>
          <p className="text-slate-400 font-bold text-sm uppercase">Restoran bulunamadı</p>
        </div>
      </div>
    );
  }

  if (yukleniyor) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-slate-400 font-bold text-sm uppercase">Yükleniyor...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <form onSubmit={handleGiris} className="bg-white p-8 rounded-2xl shadow-sm w-full max-w-sm space-y-5 text-center">
        <div className="space-y-1">
          <span className="text-3xl">🔐</span>
          <h1 className="text-lg font-black uppercase text-slate-900">{restoranAd}</h1>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Yönetim Paneli Girişi</p>
        </div>
        {hata && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-center">
            <p className="text-red-600 text-xs font-bold">{hata}</p>
          </div>
        )}
        <input
          type="password"
          value={sifre}
          onChange={e => setSifre(e.target.value)}
          placeholder="Yönetici şifresi"
          className="w-full bg-slate-50 border p-3 rounded-xl text-sm font-semibold text-center tracking-widest focus:outline-amber-500"
          autoFocus
        />
        <button type="submit" className="w-full bg-slate-900 text-white font-bold text-xs py-3 rounded-xl hover:bg-slate-800 transition-all uppercase tracking-wide">
          GİRİŞ YAP
        </button>
      </form>
    </div>
  );
}
