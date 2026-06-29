"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import styles from "../page.module.css";
import { Button } from "@/components/ui/Button";

export function BecomeSellerForm() {
  const router = useRouter();
  
  const [brandName, setBrandName] = useState("");
  const [description, setDescription] = useState("");
  const [bankName, setBankName] = useState("");
  const [bankAccountNumber, setBankAccountNumber] = useState("");
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch("/api/seller/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brandName, description, bankName, bankAccountNumber }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Pengajuan gagal");
      }

      setSuccess(data.message);
      
      // Refresh to show pending status
      setTimeout(() => {
        router.refresh();
      }, 2000);
      
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      {error && <div style={{ color: 'var(--error)', marginBottom: '1rem' }}>{error}</div>}
      {success && <div style={{ color: 'var(--success)', marginBottom: '1rem' }}>{success}</div>}
      
      <div className={styles.formGroup}>
        <label className={styles.label}>Nama Brand / Organisasi</label>
        <input 
          type="text" 
          className={styles.input} 
          value={brandName}
          onChange={(e) => setBrandName(e.target.value)}
          required 
        />
      </div>
      
      <div className={styles.formGroup}>
        <label className={styles.label}>Deskripsi Singkat</label>
        <textarea 
          className={styles.input} 
          style={{ minHeight: '100px', resize: 'vertical' }}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      <div className={styles.formGroup}>
        <label className={styles.label}>Nama Bank</label>
        <input 
          type="text" 
          className={styles.input} 
          value={bankName}
          onChange={(e) => setBankName(e.target.value)}
          required 
          placeholder="Misal: BCA, Mandiri, BNI"
        />
      </div>

      <div className={styles.formGroup}>
        <label className={styles.label}>Nomor Rekening</label>
        <input 
          type="text" 
          className={styles.input} 
          value={bankAccountNumber}
          onChange={(e) => setBankAccountNumber(e.target.value.replace(/\D/g, ''))}
          required 
        />
      </div>
      
      <div style={{ marginTop: '1.5rem' }}>
        <Button type="submit" variant="primary" disabled={isLoading}>
          {isLoading ? "Mengirim Pengajuan..." : "Kirim Pengajuan"}
        </Button>
      </div>
    </form>
  );
}
