"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";

export function CreateOrganizerForm() {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const res = await fetch("/api/seller/organizers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal membuat akun organizer");

      setMessage({ type: 'success', text: "Akun organizer berhasil dibuat!" });
      setFormData({ fullName: "", email: "", password: "" });
      setTimeout(() => window.location.reload(), 2000);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {message && (
        <div style={{ padding: '0.75rem', backgroundColor: message.type === 'success' ? 'var(--success-light, #ecfdf5)' : 'var(--error-light, #fef2f2)', color: message.type === 'success' ? 'var(--success, #10b981)' : 'var(--error, #ef4444)', borderRadius: '8px', fontSize: '0.9rem' }}>
          {message.text}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <label style={{ fontSize: '0.9rem', fontWeight: 600 }}>Nama Lengkap Staff</label>
        <input 
          type="text" 
          required
          value={formData.fullName}
          onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
          disabled={loading}
          style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)' }}
        />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <label style={{ fontSize: '0.9rem', fontWeight: 600 }}>Email Login</label>
        <input 
          type="email" 
          required
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          disabled={loading}
          style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)' }}
        />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <label style={{ fontSize: '0.9rem', fontWeight: 600 }}>Password Awal</label>
        <input 
          type="text" 
          required
          minLength={6}
          value={formData.password}
          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
          disabled={loading}
          style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)' }}
        />
      </div>
      
      <div style={{ marginTop: '0.5rem' }}>
        <Button type="submit" disabled={loading} style={{ width: '100%', height: '45px' }}>
          {loading ? "Menyimpan..." : "Buat Akun"}
        </Button>
      </div>
    </form>
  );
}
