import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, resimReferansKontrol } from "@/lib/supabaseAdmin";
import { dosyaAdiniCikar } from "@/lib/supabase";

async function verifyAdmin(request: NextRequest) {
  const superAdmin = request.cookies.get("superAdmin")?.value;
  if (superAdmin === "true") return true;

  const allCookies = request.cookies.getAll();
  for (const cookie of allCookies) {
    if (cookie.name.startsWith("isAdmin_") && cookie.value === "true")
      return true;
  }
  return false;
}

export async function POST(request: NextRequest) {
  try {
    if (!(await verifyAdmin(request))) {
      return NextResponse.json(
        { success: false, error: "Yetkisiz erişim" },
        { status: 401 },
      );
    }

    const { operation, dosyaAdi, dosya, url } = await request.json();
    const admin = getSupabaseAdmin();

    switch (operation) {
      case "upload": {
        const byteCharacters = atob(dosya.base64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: dosya.contentType });

        const { error } = await admin.storage
          .from("menu-resimleri")
          .upload(dosyaAdi, blob, { cacheControl: "31536000", upsert: true });

        if (error) throw error;

        const { data: publicUrlData } = admin.storage
          .from("menu-resimleri")
          .getPublicUrl(dosyaAdi);
        return NextResponse.json({
          success: true,
          publicUrl: publicUrlData?.publicUrl,
        });
      }
      case "delete": {
        const dosya = dosyaAdiniCikar(url);
        if (!dosya) return NextResponse.json({ success: true });

        const referans = await resimReferansKontrol(url);
        if (!referans.kullanilmiyor) {
          return NextResponse.json({
            success: true,
            silindi: false,
            mesaj: `Resim ${referans.referansSayisi} farklı yerde kullanılıyor, silinmedi.`,
          });
        }

        const { error } = await admin.storage
          .from("menu-resimleri")
          .remove([dosya]);
        if (error) throw error;

        return NextResponse.json({ success: true, silindi: true });
      }
      default:
        return NextResponse.json(
          { success: false, error: "Geçersiz operation" },
          { status: 400 },
        );
    }
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 },
    );
  }
}
