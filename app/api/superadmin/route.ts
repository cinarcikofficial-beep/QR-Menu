import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit } from '@/lib/rateLimit';

export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
    const rateLimitKey = `superadmin:${ip}`;
    const { allowed, retryAfter } = checkRateLimit(rateLimitKey);

    if (!allowed) {
      return NextResponse.json(
        { success: false, error: `Çok fazla deneme. ${retryAfter} saniye bekleyin.` },
        { status: 429 }
      );
    }

    const { sifre } = await request.json();

    if (!sifre) {
      return NextResponse.json({ success: false, error: 'Eksik bilgi' }, { status: 400 });
    }

    if (sifre.length < 8) {
      return NextResponse.json({ success: false, error: 'Şifre en az 8 karakter olmalıdır' }, { status: 400 });
    }

    const adminSifre = process.env.SUPER_ADMIN_PASSWORD;
    if (!adminSifre) {
      return NextResponse.json({ success: false, error: 'Sunucu yapılandırma hatası' }, { status: 500 });
    }

    if (sifre !== adminSifre) {
      return NextResponse.json({ success: false, error: 'Hatalı şifre' }, { status: 401 });
    }

    const response = NextResponse.json({ success: true });
    response.cookies.set('superAdmin', 'true', {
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
