import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

async function verifyAdmin(restoran_id: string, request: NextRequest) {
  const superAdmin = request.cookies.get('superAdmin')?.value;
  if (superAdmin === 'true') return true;

  const { data: restoran, error } = await getSupabaseAdmin()
    .from('restoranlar')
    .select('slug')
    .eq('id', restoran_id)
    .single();

  if (error || !restoran) return false;

  const adminSession = request.cookies.get(`isAdmin_${restoran.slug}`)?.value;
  return adminSession === 'true';
}

export async function POST(request: NextRequest) {
  try {
    const { restoran_id, operation, data, filters } = await request.json();

    if (!restoran_id) {
      return NextResponse.json({ success: false, error: 'restoran_id gerekli' }, { status: 400 });
    }

    if (!(await verifyAdmin(restoran_id, request))) {
      return NextResponse.json({ success: false, error: 'Yetkisiz erişim' }, { status: 401 });
    }

    const admin = getSupabaseAdmin();
    let result;

    switch (operation) {
      case 'insert':
        result = await admin.from('ayarlar').insert([{ ...data, restoran_id }]);
        break;
      case 'upsert':
        result = await admin.from('ayarlar').upsert({ ...data, restoran_id }, { onConflict: 'restoran_id' });
        break;
      case 'delete':
        result = await admin.from('ayarlar').delete().eq('restoran_id', restoran_id);
        break;
      case 'update':
        let query = admin.from('ayarlar').update(data).eq('restoran_id', restoran_id);
        result = await query;
        break;
      default:
        return NextResponse.json({ success: false, error: 'Geçersiz operation' }, { status: 400 });
    }

    if (result?.error) throw result.error;

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
