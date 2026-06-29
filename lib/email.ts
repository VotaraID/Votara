import nodemailer from 'nodemailer';
import QRCode from 'qrcode';

/**
 * Escape HTML entities to prevent XSS in email templates.
 */
function escapeHtml(unsafe: string): string {
  return String(unsafe)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Menggunakan konfigurasi SMTP Gmail yang mengambil kredensial dari environment variables (.env)
const smtpUser = process.env.SMTP_USER;
const smtpPass = process.env.SMTP_PASSWORD;

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false,
  auth: {
    user: smtpUser,
    pass: smtpPass,
  },
});

/**
 * Send an email with E-Ticket PDF attached
 */
export async function sendTicketEmail(to: string, ticketData: any, pdfBuffer: Buffer) {
  try {
    console.log(`[Email Service] Preparing ticket email for ${to}...`);
    
    if (!process.env.SMTP_USER || !process.env.SMTP_PASSWORD) {
      console.error("[Email Service] ERROR: SMTP_USER or SMTP_PASSWORD is not set.");
      return;
    }

    const info = await transporter.sendMail({
      from: `"Votara System" <${process.env.SMTP_USER}>`,
      to,
      subject: `🎫 E-Ticket: ${escapeHtml(ticketData.eventName)}`,
      html: `
        <div style="font-family:'Segoe UI',Arial,sans-serif; max-width:600px; margin:0 auto;">
          
          <div style="background:#111; color:#fff; padding:20px 32px; border-radius:12px 12px 0 0; text-align:center;">
            <h1 style="margin:0; font-size:18px; letter-spacing:1px;">● VOTARA E-TICKET</h1>
          </div>

          <div style="background:#ffffff; padding:32px; border:1px solid #eee; border-top:none; border-radius:0 0 12px 12px;">
            
            <h2 style="color:#111; margin:0 0 4px; font-size:20px;">${escapeHtml(ticketData.eventName)}</h2>
            <p style="color:#888; font-size:14px; margin:0 0 24px;">Kategori: <strong>${escapeHtml(ticketData.categoryName)}</strong></p>
            
            <div style="background:#f9f9f9; padding:16px; border-radius:8px; text-align:center; margin-bottom:24px;">
              <p style="margin:0 0 4px; font-size:12px; color:#999;">Kode Tiket</p>
              <code style="font-size:12px; background:#fff; padding:8px 16px; border-radius:6px; color:#333; border:1px solid #eee;">${escapeHtml(ticketData.qrCodeHash)}</code>
            </div>

            <p style="font-size:14px; color:#888; background:#f5f5f5; padding:16px; border-radius:8px; text-align:center;">
              📎 File <strong>E-Ticket PDF</strong> (berisi QR Code) terlampir pada email ini.<br/>
              <span style="font-size:12px;">Simpan atau cetak file tersebut dan tunjukkan saat memasuki venue.</span>
            </p>
            
            <hr style="border:none; border-top:1px solid #eee; margin:24px 0;" />
            <p style="font-size:11px; color:#bbb; text-align:center; margin:0;">
              Email ini dikirim otomatis oleh sistem Votara. Jangan membalas email ini.
            </p>
          </div>
        </div>
      `,
      attachments: [
        {
          filename: `e-ticket-${ticketData.qrCodeHash.slice(0, 12)}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
      ],
    });

    console.log(`[Email Service] ✅ Ticket email sent to ${to} (Message ID: ${info.messageId})`);
    return info;
  } catch (error) {
    console.error("[Email Service] ❌ Failed to send ticket email:", error);
    throw error;
  }
}

/**
 * Send an OTP Email for Registration/Login
 */
export async function sendOTPEmail(to: string, otp: string) {
  try {
    console.log(`[Email Service] Sending OTP to ${to}...`);
    
    if (!smtpUser || !smtpPass) {
      console.warn("[Email Service] WARNING: SMTP credentials missing, simulating OTP email.");
      return true; // Simulate success for dev if no credentials
    }

    await transporter.sendMail({
      from: `"Votara System" <${process.env.SMTP_USER}>`,
      to,
      subject: `Kode Verifikasi Votara Anda`,
      text: `Halo,\n\nKode OTP Anda adalah: ${otp}\n\nKode ini berlaku selama 10 menit. Jangan berikan kode ini kepada siapapun.\n\nSalam,\nTim Votara`,
      html: `
        <div style="font-family: sans-serif; padding: 20px;">
          <h2>Kode OTP Votara</h2>
          <p>Berikut adalah kode OTP Anda untuk verifikasi:</p>
          <h1 style="letter-spacing: 5px; color: #4F46E5;">${otp}</h1>
          <p>Kode ini berlaku selama 10 menit. Jangan berikan kode ini kepada siapapun.</p>
          <hr />
          <p style="font-size: 0.8rem; color: gray;">Email ini dikirim otomatis oleh sistem Votara.</p>
        </div>
      `,
    });

    console.log(`[Email Service] OTP successfully sent to ${to}`);
    return true;
  } catch (error) {
    console.error("[Email Service] Failed to send OTP email:", error);
    return false;
  }
}

/**
 * Send an email when withdrawal is approved (includes transfer proof)
 */
export async function sendWithdrawalSuccessEmail(to: string, amount: number, bankName: string, accountName: string, proofUrl: string) {
  try {
    console.log(`[Email Service] Sending withdrawal success email to ${to}...`);
    
    if (!smtpUser || !smtpPass) {
      console.warn("[Email Service] WARNING: SMTP credentials missing.");
      return true;
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const fullProofUrl = proofUrl.startsWith("http") ? proofUrl : `${appUrl}${proofUrl}`;

    await transporter.sendMail({
      from: `"Votara Finance" <${process.env.SMTP_USER}>`,
      to,
      subject: `✅ Penarikan Dana Sebesar Rp ${amount.toLocaleString("id-ID")} Berhasil`,
      html: `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #eee; border-radius: 8px; overflow: hidden;">
          <div style="background: #10B981; color: white; padding: 20px; text-align: center;">
            <h2 style="margin: 0;">Penarikan Dana Berhasil</h2>
          </div>
          <div style="padding: 24px;">
            <p>Halo,</p>
            <p>Penarikan dana Anda telah berhasil diproses dan ditransfer ke rekening Anda dengan rincian sebagai berikut:</p>
            
            <div style="background: #f9fafb; padding: 16px; border-radius: 6px; margin: 20px 0;">
              <p style="margin: 4px 0;"><strong>Bank:</strong> ${bankName}</p>
              <p style="margin: 4px 0;"><strong>Nama Pemilik:</strong> ${accountName}</p>
              <p style="margin: 4px 0;"><strong>Jumlah:</strong> Rp ${amount.toLocaleString("id-ID")}</p>
            </div>

            <p>Admin kami telah melampirkan bukti transfer. Anda dapat melihat buktinya melalui tautan di bawah ini:</p>
            
            <div style="text-align: center; margin: 24px 0;">
              <a href="${fullProofUrl}" target="_blank" style="background: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
                Lihat Bukti Transfer
              </a>
            </div>

            <p style="font-size: 14px; color: #666;">Jika Anda tidak menerima dana dalam 1x24 jam kerja, silakan hubungi tim dukungan kami.</p>
          </div>
          <div style="background: #f3f4f6; padding: 16px; text-align: center; font-size: 12px; color: #9ca3af;">
            Email ini dikirim secara otomatis oleh Votara.
          </div>
        </div>
      `,
    });

    console.log(`[Email Service] Withdrawal success email sent to ${to}`);
    return true;
  } catch (error) {
    console.error("[Email Service] Failed to send withdrawal success email:", error);
    return false;
  }
}

/**
 * Send voting confirmation email
 */
export async function sendVotingConfirmationEmail(
  to: string,
  subject: string,
  vData: { eventTitle: string; candidateName: string; voteCount: number; amount: number; orderId: string }
) {
  try {
    if (!smtpUser || !smtpPass) {
      console.warn("[Email Service] WARNING: SMTP credentials missing.");
      return true;
    }

    await transporter.sendMail({
      from: `"Votara System" <${process.env.SMTP_USER}>`,
      to,
      subject,
      html: `
        <div style="font-family:'Segoe UI',sans-serif; max-width:600px; margin:0 auto;">
          <div style="background:#111; color:#fff; padding:20px 32px; border-radius:12px 12px 0 0; text-align:center;">
            <h1 style="margin:0; font-size:18px;">✅ Voting Berhasil</h1>
          </div>
          <div style="background:#fff; padding:32px; border:1px solid #eee; border-radius:0 0 12px 12px;">
            <table style="width:100%; border-collapse:collapse; font-size:14px;">
              <tr><td style="padding:8px 0; color:#888;">Event</td><td style="text-align:right; font-weight:600;">${escapeHtml(vData.eventTitle)}</td></tr>
              <tr><td style="padding:8px 0; color:#888;">Kandidat</td><td style="text-align:right; font-weight:600;">${escapeHtml(vData.candidateName)}</td></tr>
              <tr><td style="padding:8px 0; color:#888;">Jumlah Vote</td><td style="text-align:right; font-weight:600;">${vData.voteCount} suara</td></tr>
              <tr style="border-top:1px solid #eee;"><td style="padding:12px 0; color:#888; font-weight:600;">Total</td><td style="text-align:right; font-weight:700; font-size:16px;">Rp ${Number(vData.amount).toLocaleString("id-ID")}</td></tr>
            </table>
            <p style="font-size:12px; color:#aaa; margin-top:20px; text-align:center;">ID: ${escapeHtml(vData.orderId)}</p>
          </div>
        </div>
      `,
    });

    console.log(`[Email Service] Voting confirmation sent to ${to}`);
    return true;
  } catch (error) {
    console.error("[Email Service] Failed to send voting email:", error);
    return false;
  }
}
