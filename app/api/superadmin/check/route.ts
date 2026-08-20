import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const superAdmin = request.cookies.get('superAdmin')?.value;
    if (superAdmin !== 'true') {
      return NextResponse.json({ success: false, error: 'Oturum bulunamadı' }, { status: 401 });
    }
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, error: 'Sunucu hatası' }, { status: 500 });
  }
}
