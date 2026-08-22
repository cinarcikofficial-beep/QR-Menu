import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

export async function POST(request: NextRequest) {
  try {
    const superAdmin = request.cookies.get('superAdmin')?.value;
    if (superAdmin !== 'true') {
      return NextResponse.json({ success: false, error: 'Yetkisiz erişim' }, { status: 401 });
    }

    const { operation, data, filters } = await request.json();
    const admin = getSupabaseAdmin();
    let result;

    switch (operation) {
      case 'insert':
        result = await admin.from('restoranlar').insert([data]);
        break;
      case 'update':
        result = await admin.from('restoranlar').update(data).eq('id', data.id);
        break;
      case 'delete':
        result = await admin.from('restoranlar').delete().eq('id', data.id);
        break;
      case 'updateByFilter':
        let query = admin.from('restoranlar').update(data);
        if (filters) {
          for (const [key, value] of Object.entries(filters)) {
            if (key === 'neq') {
              query = query.neq('id', value as string);
            } else {
              query = query.eq(key, value);
            }
          }
        }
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
