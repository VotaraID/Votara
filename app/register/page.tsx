"use client";

import { useState, Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import styles from "./page.module.css";
import { Button } from "@/components/ui/Button";

function RegisterForm() {
  const searchParams = useSearchParams();
  
  const [isVerifying, setIsVerifying] = useState(false);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const emailParam = searchParams.get("email");
    const verifyParam = searchParams.get("verify");
    if (emailParam && verifyParam === "true") {
      setEmail(emailParam);
      setIsVerifying(true);
      setError("Akun Anda belum diverifikasi. Silakan masukkan OTP yang telah dikirim ke email Anda.");
    }
  }, [searchParams]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, password, phone }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Registration failed");
      }

      setSuccess("Pendaftaran berhasil! Silakan periksa email Anda untuk kode OTP.");
      setIsVerifying(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Verification failed");
      }

      // Hard redirect agar Server Component membaca ulang cookie sesi
      window.location.href = '/dashboard';
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  if (isVerifying) {
    return (
      <div className={`${styles.card} animate-fade-in`}>
        <h1 className={styles.title}>Verifikasi Email</h1>
        <p className={styles.subtitle}>Masukkan 6 digit kode OTP yang dikirim ke {email}</p>

        {error && <div className={styles.error}>{error}</div>}
        {success && <div className={styles.success}>{success}</div>}

        <form className={styles.otpContainer} onSubmit={handleVerify}>
          <input
            type="text"
            className={`${styles.input} ${styles.otpInput}`}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="000000"
            required
            autoFocus
          />
          <Button type="submit" variant="primary" fullWidth disabled={isLoading || otp.length !== 6}>
            {isLoading ? "Memverifikasi..." : "Verifikasi"}
          </Button>
        </form>
      </div>
    );
  }

  return (
    <div className={`${styles.card} animate-fade-in`}>
      <h1 className={styles.title}>Daftar Akun Votara</h1>
      <p className={styles.subtitle}>Bergabunglah untuk mulai voting dan beli tiket</p>

      {error && <div className={styles.error}>{error}</div>}

      <form className={styles.form} onSubmit={handleRegister}>
        <div className={styles.formGroup}>
          <label className={styles.label} htmlFor="fullName">Nama Lengkap</label>
          <input
            id="fullName"
            type="text"
            className={styles.input}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
        </div>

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
          <label className={styles.label} htmlFor="phone">Nomor Telepon (Opsional)</label>
          <input
            id="phone"
            type="tel"
            className={styles.input}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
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
            minLength={8}
          />
        </div>

        <Button type="submit" variant="primary" fullWidth disabled={isLoading}>
          {isLoading ? "Memproses..." : "Daftar"}
        </Button>
      </form>

      <div className={styles.footer}>
        Sudah punya akun? 
        <Link href="/login" className={styles.link}>Masuk di sini</Link>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <div className={styles.container}>
      <Suspense fallback={<div className={styles.card}>Loading...</div>}>
        <RegisterForm />
      </Suspense>
    </div>
  );
}
