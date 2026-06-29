"use client";

import { useState } from "react";
import styles from "../page.module.css";
import { Button } from "@/components/ui/Button";

type UserProfile = {
  fullName: string;
  email: string;
  phone: string | null;
};

export default function ProfileEditForm({ user }: { user: UserProfile }) {
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone || "");
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage({ type: "", text: "" });

    try {
      const res = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, phone }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Gagal memperbarui profil");
      }

      setMessage({ type: "success", text: "Profil berhasil diperbarui!" });
      setIsEditing(false);
    } catch (err: any) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      {message.text && (
        <div style={{
          padding: '0.75rem',
          borderRadius: 'var(--border-radius-md)',
          marginBottom: '1rem',
          backgroundColor: message.type === 'success' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
          color: message.type === 'success' ? 'var(--success)' : 'var(--error)',
          fontSize: '0.875rem'
        }}>
          {message.text}
        </div>
      )}

      <div className={styles.formGroup}>
        <label className={styles.label}>Nama Lengkap</label>
        <input 
          type="text" 
          className={styles.input} 
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          disabled={!isEditing} 
          required
        />
      </div>
      <div className={styles.formGroup}>
        <label className={styles.label}>Email</label>
        <input 
          type="email" 
          className={styles.input} 
          value={user.email} 
          disabled 
          title="Email tidak dapat diubah"
        />
      </div>
      <div className={styles.formGroup}>
        <label className={styles.label}>Nomor Telepon</label>
        <input 
          type="tel" 
          className={styles.input} 
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          disabled={!isEditing} 
        />
      </div>
      
      <div style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem' }}>
        {isEditing ? (
          <>
            <Button type="button" variant="secondary" onClick={() => {
              setIsEditing(false);
              setFullName(user.fullName);
              setPhone(user.phone || "");
              setMessage({ type: "", text: "" });
            }}>
              Batal
            </Button>
            <Button type="submit" variant="primary" disabled={isLoading}>
              {isLoading ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </>
        ) : (
          <Button type="button" variant="primary" onClick={() => setIsEditing(true)}>
            Edit Profil
          </Button>
        )}
      </div>
    </form>
  );
}
