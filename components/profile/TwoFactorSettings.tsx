"use client";

import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { ShieldCheck, Mail, Smartphone, AlertCircle, CheckCircle2, LockKeyhole } from "lucide-react";
import { useRouter } from "next/navigation";

export function TwoFactorSettings({ enabled, method }: { enabled: boolean; method: string | null }) {
  const [setupStep, setSetupStep] = useState<"none" | "select" | "google" | "email">("none");
  const [qrCode, setQrCode] = useState<string>("");
  const [secret, setSecret] = useState<string>("");
  const [verificationCode, setVerificationCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSetup = async (selectedMethod: "google" | "email") => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/2fa/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ method: selectedMethod })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      if (selectedMethod === "google") {
        setQrCode(data.otpauth);
        setSecret(data.secret);
      }
      setSetupStep(selectedMethod);
    } catch (err: any) {
      setError(err.message || "Gagal memulai setup 2FA");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/2fa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: verificationCode })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setSetupStep("none");
      setVerificationCode("");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Kode salah");
    } finally {
      setLoading(false);
    }
  };

  const handleDisable = async () => {
    if (!confirm("Yakin ingin menonaktifkan 2FA? Keamanan akun Anda akan menurun.")) return;
    setLoading(true);
    try {
      await fetch("/api/auth/2fa/disable", { method: "POST" });
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ marginTop: '2rem', padding: '1.5rem', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-lg)', backgroundColor: 'var(--bg-primary)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
        <ShieldCheck size={24} color={enabled ? "var(--success)" : "var(--text-secondary)"} />
        <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 600 }}>Keamanan 2 Langkah (2FA)</h3>
      </div>
      
      {enabled ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ padding: '1rem', backgroundColor: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.2)', borderRadius: '8px', display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
            <CheckCircle2 color="var(--success)" size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <p style={{ margin: 0, fontWeight: 600, color: 'var(--success)', marginBottom: '0.25rem' }}>2FA Aktif</p>
              <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                Akun Anda dilindungi dengan {method === 'google' ? 'Google Authenticator' : 'Email OTP'}.
              </p>
            </div>
          </div>
          <button 
            onClick={handleDisable}
            disabled={loading}
            style={{ padding: '0.75rem', backgroundColor: 'transparent', border: '1px solid var(--error)', color: 'var(--error)', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
          >
            {loading ? 'Memproses...' : 'Nonaktifkan 2FA'}
          </button>
        </div>
      ) : (
        <div>
          {setupStep === "none" && (
            <>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
                Tambahkan lapisan keamanan ekstra ke akun Anda. Anda akan diminta memasukkan kode unik setiap kali login.
              </p>
              <button 
                onClick={() => setSetupStep("select")}
                style={{ width: '100%', padding: '0.875rem', backgroundColor: 'var(--brand-primary)', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 600, cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem' }}
              >
                <LockKeyhole size={18} /> Aktifkan 2FA Sekarang
              </button>
            </>
          )}

          {setupStep === "select" && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <p style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.5rem' }}>Pilih metode verifikasi:</p>
              
              <button 
                onClick={() => handleSetup("google")}
                disabled={loading}
                style={{ padding: '1rem', border: '1px solid var(--border-color)', borderRadius: '8px', backgroundColor: 'transparent', display: 'flex', alignItems: 'center', gap: '1rem', cursor: 'pointer', textAlign: 'left' }}
              >
                <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: 'rgba(99, 102, 241, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--brand-primary)' }}>
                  <Smartphone size={20} />
                </div>
                <div>
                  <h4 style={{ margin: 0, fontWeight: 600, fontSize: '1rem' }}>Google Authenticator</h4>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>Lebih cepat dan aman via aplikasi</p>
                </div>
              </button>

              <button 
                onClick={() => handleSetup("email")}
                disabled={loading}
                style={{ padding: '1rem', border: '1px solid var(--border-color)', borderRadius: '8px', backgroundColor: 'transparent', display: 'flex', alignItems: 'center', gap: '1rem', cursor: 'pointer', textAlign: 'left' }}
              >
                <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: 'rgba(99, 102, 241, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--brand-primary)' }}>
                  <Mail size={20} />
                </div>
                <div>
                  <h4 style={{ margin: 0, fontWeight: 600, fontSize: '1rem' }}>Email OTP</h4>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>Kode dikirim ke email terdaftar</p>
                </div>
              </button>

              <button onClick={() => setSetupStep("none")} style={{ marginTop: '0.5rem', background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.875rem' }}>Batal</button>
            </div>
          )}

          {(setupStep === "google" || setupStep === "email") && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {setupStep === "google" ? (
                <>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>1. Scan QR code di bawah ini menggunakan aplikasi Google Authenticator.</p>
                  <div style={{ display: 'flex', justifyContent: 'center', padding: '1rem', backgroundColor: 'white', borderRadius: '8px', alignSelf: 'center' }}>
                    {qrCode && <QRCodeSVG value={qrCode} size={150} />}
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textAlign: 'center' }}>Atau masukkan kode ini: <strong>{secret}</strong></p>
                </>
              ) : (
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Kode 6 digit telah dikirim ke email Anda. Silakan periksa kotak masuk.</p>
              )}

              <div>
                <p style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.5rem' }}>2. Masukkan kode verifikasi:</p>
                <input 
                  type="text" 
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  style={{ width: '100%', padding: '0.875rem', fontSize: '1.25rem', letterSpacing: '4px', textAlign: 'center', border: '1px solid var(--border-color)', borderRadius: '6px', backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                />
              </div>

              {error && <p style={{ color: 'var(--error)', fontSize: '0.875rem', margin: 0, display: 'flex', alignItems: 'center', gap: '0.25rem' }}><AlertCircle size={14} /> {error}</p>}

              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button 
                  onClick={() => setSetupStep("select")}
                  disabled={loading}
                  style={{ flex: 1, padding: '0.875rem', backgroundColor: 'transparent', border: '1px solid var(--border-color)', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
                >
                  Batal
                </button>
                <button 
                  onClick={handleVerify}
                  disabled={loading || verificationCode.length < 6}
                  style={{ flex: 2, padding: '0.875rem', backgroundColor: 'var(--brand-primary)', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 600, cursor: 'pointer', opacity: (loading || verificationCode.length < 6) ? 0.7 : 1 }}
                >
                  {loading ? 'Memverifikasi...' : 'Verifikasi & Aktifkan'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
