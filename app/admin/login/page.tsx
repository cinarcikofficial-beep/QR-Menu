'use client';
import { useState, useEffect } from 'react';

export default function SuperAdminLogin() {
  const [sifre, setSifre] = useState('');
  const [hata, setHata] = useState('');

  useEffect(() => {
    document.cookie.split(';').forEach(c => {
      if (c.trim().startsWith('superAdmin=')) {
        window.location.href = '/admin';
      }
    });
  }, []);

  const handleGiris = async (e: React.FormEvent) => {
    e.preventDefault();
    setHata('');
    try {
      const res = await fetch('/api/superadmin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sifre }),
      });
      const data = await res.json();

      if (data.success) {
        window.location.href = '/admin';
      } else {
        setHata('Hatalı şifre!');
      }
    } catch {
      setHata('Bağlantı hatası!');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0d0d0d] p-4">
      <form onSubmit={handleGiris} className="bg-dark-card border border-dark-border p-8 rounded-2xl w-full max-w-sm space-y-5 text-center">
        <div className="space-y-1">
          <span className="text-3xl">🛡️</span>
          <h1 className="text-lg font-heading font-bold text-white uppercase">Süper Admin</h1>
          <p className="text-[10px] font-medium text-gold/50 uppercase tracking-wider">Yönetim Paneli Girişi</p>
        </div>
        {hata && (
          <div className="bg-red-950/30 border border-red-900/50 rounded-xl p-3 text-center">
            <p className="text-red-400 text-xs font-bold">{hata}</p>
          </div>
        )}
        <input
          type="password"
          value={sifre}
          onChange={e => setSifre(e.target.value)}
          placeholder="Yönetici şifresi"
          className="w-full bg-dark-surface border border-dark-border p-3 rounded-xl text-sm font-medium text-white text-center tracking-widest focus:outline-gold/50"
          autoFocus
        />
        <button type="submit" className="w-full bg-gold text-dark font-bold text-xs py-3 rounded-xl hover:bg-gold-light transition-all uppercase tracking-wide">
          GİRİŞ YAP
        </button>
      </form>
    </div>
  );
}
