'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function AdminLogin() {
  const router = useRouter();
  const [sifre, setSifre] = useState('');

  const handleGiris = (e: React.FormEvent) => {
    e.preventDefault();

    // Kaplan Restoran panel giriş şifresi
    if (sifre === '123') {
      // 🔐 Admin panelinin kapıyı açması için hem sessionStorage hem localStorage anahtarlarını yazıyoruz
      sessionStorage.setItem('isAdmin', 'true');
      localStorage.setItem('isAdmin', 'true');
      
      // 🚀 Dosya adı (page.tsx) yerine doğrudan '/admin' url yoluna yönlendiriyoruz
      router.push('/admin');
    } else {
      alert('Hatalı şifre girdiniz!');
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4" style={{ fontFamily: 'sans-serif' }}>
      <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-sm border border-slate-100">
        <div className="text-center mb-6">
          <h2 className="text-xl font-black text-slate-800 tracking-tight">KAPLAN YÖNETİM</h2>
          <p className="text-xs text-slate-400 mt-1">Lütfen yönetici şifresini giriniz</p>
        </div>
        
        <form onSubmit={handleGiris} className="space-y-4">
          <input
            type="password"
            placeholder="Şifre"
            value={sifre}
            onChange={(e) => setSifre(e.target.value)}
            className="w-full p-3 rounded-xl border border-slate-200 text-sm bg-slate-50 focus:outline-none focus:border-orange-500"
          />
          <button
            type="submit"
            className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold p-3 rounded-xl text-sm transition"
          >
            Giriş Yap 🔐
          </button>
        </form>
      </div>
    </div>
  );
}