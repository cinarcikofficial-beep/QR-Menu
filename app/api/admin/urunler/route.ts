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
    const { restoran_id, operation, data, items, filters } = await request.json();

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
        result = await admin.from('urunler').insert([data]);
        break;
      case 'update':
        result = await admin.from('urunler').update(data).eq('id', data.id);
        break;
      case 'delete':
        result = await admin.from('urunler').delete().eq('id', data.id);
        break;
      case 'deleteByRestoran':
        result = await admin.from('urunler').delete().eq('restoran_id', restoran_id);
        break;
      case 'bulkUpdate':
        const promises = (items as any[]).map(item =>
          admin.from('urunler').update({ sira: item.sira }).eq('id', item.id)
        );
        const results = await Promise.all(promises);
        const errors = results.filter(r => r.error);
        if (errors.length > 0) {
          return NextResponse.json({ success: false, error: errors[0].error.message }, { status: 500 });
        }
        return NextResponse.json({ success: true });
      case 'updateByFilter':
        let query = admin.from('urunler').update(data);
        if (filters) {
          for (const [key, value] of Object.entries(filters)) {
            query = query.eq(key, value);
          }
        }
        result = await query;
        break;
      default:
        return NextResponse.json({ success: false, error: 'Geçersiz operation' }, { status: 400 });
    }

    if (result?.error) throw result.error;

    return NextResponse.json({ success: true, data: result?.data });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
