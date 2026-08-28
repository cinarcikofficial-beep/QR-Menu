import { type NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";

export async function POST(req: NextRequest) {
  try {
    const gmailUser = process.env.GMAIL_USER;
    const gmailPass = process.env.GMAIL_APP_PASSWORD;

    if (!gmailUser || !gmailPass) {
      return NextResponse.json(
        { success: false, error: "Gmail bilgileri tanımlı değil" },
        { status: 500 },
      );
    }

    const { to, restoranAd, slug, qrBase64 } = await req.json();

    if (!to || !restoranAd || !slug || !qrBase64) {
      return NextResponse.json(
        { success: false, error: "Eksik parametre" },
        { status: 400 },
      );
    }

    const menuUrl = `https://qr-menu-gold-delta.vercel.app/${slug}`;

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"></head>
      <body style="margin:0;padding:0;background:#f4f4f4;font-family:Arial,sans-serif;">
        <div style="max-width:500px;margin:40px auto;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.08);">
          <div style="background:linear-gradient(135deg,#1a1a1a,#2d2d2d);padding:32px 24px;text-align:center;">
            <h1 style="color:#d4a843;font-size:20px;margin:0;letter-spacing:2px;">🍽️ ${restoranAd}</h1>
            <p style="color:#999;font-size:11px;margin:8px 0 0;letter-spacing:1px;">DİJİTAL MENÜ</p>
          </div>
          <div style="padding:32px 24px;text-align:center;">
            <p style="color:#333;font-size:14px;margin:0 0 20px;">Menümüzü görüntülemek için QR kodu okutunuz veya aşağıdaki linke tıklayınız:</p>
            <div style="background:#f8f8f8;padding:20px;border-radius:12px;display:inline-block;margin-bottom:20px;">
              <img src="cid:qr-code" alt="QR Kod" style="width:180px;height:180px;" />
            </div>
            <br/><br/>
            <a href="${menuUrl}" style="display:inline-block;background:#d4a843;color:#1a1a1a;text-decoration:none;padding:12px 32px;border-radius:8px;font-weight:bold;font-size:13px;letter-spacing:1px;">MENÜYÜ GÖRÜNTÜLE</a>
            <p style="color:#999;font-size:11px;margin:20px 0 0;word-break:break-all;">${menuUrl}</p>
          </div>
          <div style="background:#f8f8f8;padding:16px 24px;text-align:center;border-top:1px solid #eee;">
            <p style="color:#bbb;font-size:10px;margin:0;">QR Menü ile oluşturulmuştur</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const qrBuffer = Buffer.from(
      qrBase64.replace(/^data:image\/png;base64,/, ""),
      "base64",
    );

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: gmailUser,
        pass: gmailPass,
      },
    });

    await transporter.sendMail({
      from: `"QR Menü" <${gmailUser}>`,
      to,
      subject: `${restoranAd} - Dijital Menü`,
      html: htmlContent,
      attachments: [
        {
          filename: `${slug}-qr-kod.png`,
          content: qrBuffer,
          cid: "qr-code",
        },
      ],
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 },
    );
  }
}
