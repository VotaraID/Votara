"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ImageUpload } from "@/components/ui/ImageUpload";

export function KycForm() {
  const [formData, setFormData] = useState({
    fullName: "",
    nik: "",
    birthDate: "",
    address: "",
    ktpPhotoPath: "",
    selfiePhotoPath: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!formData.ktpPhotoPath || !formData.selfiePhotoPath) {
      setError("Mohon unggah Foto KTP dan Foto Selfie");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/seller/kyc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengajukan KYC");

      // Reload to show pending status
      window.location.reload();
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {error && (
        <div style={{ padding: '0.75rem', backgroundColor: 'var(--error-light, #fef2f2)', color: 'var(--error, #ef4444)', borderRadius: '8px', fontSize: '0.9rem' }}>
          {error}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <label style={{ fontSize: '0.9rem', fontWeight: 600 }}>Nama Lengkap (Sesuai KTP)</label>
        <input
          type="text"
          required
          value={formData.fullName}
          onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
          style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
        />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <label style={{ fontSize: '0.9rem', fontWeight: 600 }}>NIK (Nomor Induk Kependudukan)</label>
        <input
          type="text"
          required
          maxLength={16}
          minLength={16}
          pattern="[0-9]{16}"
          value={formData.nik}
          onChange={(e) => setFormData({ ...formData, nik: e.target.value })}
          style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
        />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <label style={{ fontSize: '0.9rem', fontWeight: 600 }}>Tanggal Lahir</label>
        <input
          type="date"
          required
          value={formData.birthDate}
          onChange={(e) => setFormData({ ...formData, birthDate: e.target.value })}
          style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
        />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <label style={{ fontSize: '0.9rem', fontWeight: 600 }}>Alamat Lengkap</label>
        <textarea
          required
          rows={3}
          value={formData.address}
          onChange={(e) => setFormData({ ...formData, address: e.target.value })}
          style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)', resize: 'vertical' }}
        />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <label style={{ fontSize: '0.9rem', fontWeight: 600 }}>Foto KTP</label>
        <ImageUpload
          onUploadSuccess={(url) => setFormData({ ...formData, ktpPhotoPath: url })}
          defaultUrl={formData.ktpPhotoPath}
          aspectRatio={16/9}
        />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <label style={{ fontSize: '0.9rem', fontWeight: 600 }}>Foto Selfie dengan KTP</label>
        <ImageUpload
          onUploadSuccess={(url) => setFormData({ ...formData, selfiePhotoPath: url })}
          defaultUrl={formData.selfiePhotoPath}
          aspectRatio={3/4}
        />
      </div>

      <Button type="submit" disabled={loading} style={{ marginTop: '1rem', height: '45px' }}>
        {loading ? "Mengajukan..." : "Ajukan KYC"}
      </Button>
    </form>
  );
}
