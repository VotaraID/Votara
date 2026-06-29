"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import styles from "./page.module.css";
import { Button } from "@/components/ui/Button";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const [step, setStep] = useState<"login" | "2fa">("login");
  const [twoFactorMethod, setTwoFactorMethod] = useState<string>("");
  const [twoFactorCode, setTwoFactorCode] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      if (step === "login") {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password, rememberMe }),
        });

        const data = await res.json();

        if (!res.ok) {
          if (data.code === 'UNVERIFIED_EMAIL') {
            router.push(`/register?email=${encodeURIComponent(email)}&verify=true`);
          } else {
            throw new Error(data.error || "Login failed");
          }
        } else if (data.requires2FA) {
          setStep("2fa");
          setTwoFactorMethod(data.method);
        } else {
          // Hard redirect agar Server Component (layout.tsx) membaca ulang cookie sesi
          window.location.href = '/dashboard';
        }
      } else {
        const res = await fetch("/api/auth/2fa/login-verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: twoFactorCode }),
        });

        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || "Verifikasi 2FA gagal");
        } else {
          window.location.href = '/dashboard';
        }
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={`${styles.card} animate-fade-in`}>
        <h1 className={styles.title}>Selamat Datang Kembali</h1>
        <p className={styles.subtitle}>Masuk ke akun Votara Anda</p>

        {error && <div className={styles.error}>{error}</div>}

        <form className={styles.form} onSubmit={handleSubmit}>
          {step === "login" ? (
            <>
              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="email">Email</label>
                <input
                  id="email"
                  type="email"
                  className={styles.input}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="password">Password</label>
                <input
                  id="password"
                  type="password"
                  className={styles.input}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <div className={styles.checkboxGroup}>
                <input
                  id="rememberMe"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <label className={styles.checkboxLabel} htmlFor="rememberMe">Ingat Saya</label>
              </div>

              <Button type="submit" variant="primary" fullWidth disabled={isLoading}>
                {isLoading ? "Memproses..." : "Masuk"}
              </Button>
            </>
          ) : (
            <>
              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="2fa-code">
                  {twoFactorMethod === 'email' ? 'Kode OTP (dari Email)' : 'Kode Google Authenticator'}
                </label>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '1rem', marginTop: '-0.25rem' }}>
                  {twoFactorMethod === 'email' 
                    ? 'Kami telah mengirimkan 6 digit kode ke email Anda.' 
                    : 'Buka aplikasi Google Authenticator Anda dan masukkan kode 6 digit.'}
                </p>
                <input
                  id="2fa-code"
                  type="text"
                  className={styles.input}
                  value={twoFactorCode}
                  onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  style={{ textAlign: 'center', letterSpacing: '4px', fontSize: '1.25rem' }}
                  required
                />
              </div>

              <Button type="submit" variant="primary" fullWidth disabled={isLoading || twoFactorCode.length < 6}>
                {isLoading ? "Memverifikasi..." : "Verifikasi"}
              </Button>
              <button 
                type="button" 
                onClick={() => setStep("login")}
                style={{ width: '100%', marginTop: '1rem', background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.875rem' }}
              >
                Kembali ke Login
              </button>
            </>
          )}
        </form>

        <div className={styles.footer}>
          Belum punya akun? 
          <Link href="/register" className={styles.link}>Daftar Sekarang</Link>
        </div>
      </div>
    </div>
  );
}
