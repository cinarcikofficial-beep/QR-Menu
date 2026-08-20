import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { checkRateLimit } from '@/lib/rateLimit';

export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
    const { slug, sifre } = await request.json();

    if (!slug || !sifre) {
      return NextResponse.json({ success: false, error: 'Eksik bilgi' }, { status: 400 });
    }

    const slugRegex = /^[a-z0-9]+(-[a-z0-9]+)*$/;
    if (!slugRegex.test(slug)) {
      return NextResponse.json({ success: false, error: 'Geçersiz slug' }, { status: 400 });
    }

    const rateLimitKey = `auth:${slug}:${ip}`;
    const { allowed, retryAfter } = checkRateLimit(rateLimitKey);

    if (!allowed) {
      return NextResponse.json(
        { success: false, error: `Çok fazla deneme. ${retryAfter} saniye bekleyin.` },
        { status: 429 }
      );
    }

    const { data: restoran, error } = await supabase
      .from('restoranlar')
      .select('id, sifre')
      .eq('slug', slug)
      .eq('aktif', true)
      .single();

    if (error || !restoran) {
      return NextResponse.json({ success: false, error: 'Restoran bulunamadı' }, { status: 404 });
    }

    if (restoran.sifre !== sifre) {
      return NextResponse.json({ success: false, error: 'Hatalı şifre' }, { status: 401 });
    }

    const response = NextResponse.json({ success: true });
    response.cookies.set(`isAdmin_${slug}`, 'true', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });

    return response;
  } catch {
    return NextResponse.json({ success: false, error: 'Sunucu hatası' }, { status: 500 });
  }
}
