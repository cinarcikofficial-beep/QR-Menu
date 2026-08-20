import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const slug = url.searchParams.get('slug');

    if (!slug) {
      return NextResponse.json({ success: false, error: 'Eksik slug' }, { status: 400 });
    }

    const adminSession = request.cookies.get(`isAdmin_${slug}`)?.value;
    if (adminSession !== 'true') {
      return NextResponse.json({ success: false, error: 'Oturum bulunamadı' }, { status: 401 });
    }

    const { data: restoran, error } = await supabase
      .from('restoranlar')
      .select('id')
      .eq('slug', slug)
      .eq('aktif', true)
      .single();

    if (error || !restoran) {
      return NextResponse.json({ success: false, error: 'Restoran bulunamadı' }, { status: 404 });
    }

    return NextResponse.json({ success: true, restoranId: restoran.id });
  } catch {
    return NextResponse.json({ success: false, error: 'Sunucu hatası' }, { status: 500 });
  }
}
