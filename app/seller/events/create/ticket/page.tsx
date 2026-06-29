"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import styles from "@/app/dashboard/page.module.css";
import { Button } from "@/components/ui/Button";
import { ImageUpload } from "@/components/ui/ImageUpload";

export default function CreateTicketEventPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    bannerUrl: "",
    location: "",
    startDate: "",
    endDate: "",
  });

  const [categories, setCategories] = useState([
    { name: "", description: "", price: "", totalQuota: "" }
  ]);

  const handleAddCategory = () => {
    setCategories([...categories, { name: "", description: "", price: "", totalQuota: "" }]);
  };

  const handleRemoveCategory = (index: number) => {
    setCategories(categories.filter((_, i) => i !== index));
  };

  const handleCategoryChange = (index: number, field: string, value: string) => {
    const newCategories = [...categories];
    newCategories[index] = { ...newCategories[index], [field]: value };
    setCategories(newCategories);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    if (categories.length < 1) {
      setError("Minimal harus ada 1 kategori tiket");
      setIsLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/seller/events/ticket", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          categories
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal membuat event");

      router.push("/seller/events");
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className={styles.header}>
        <h1 className={styles.title}>Buat Event Tiket</h1>
        <p className={styles.subtitle}>Isi detail event dan kategori tiket yang akan dijual</p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className={styles.card}>
          <h2 style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '1rem' }}>Informasi Event</h2>
          {error && <div style={{ color: 'var(--error)', marginBottom: '1rem' }}>{error}</div>}
          
          <div className={styles.formGroup}>
            <label className={styles.label}>Judul Event</label>
            <input type="text" className={styles.input} required 
              value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>Deskripsi (Opsional)</label>
            <textarea className={styles.input} style={{ minHeight: '100px' }}
              value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>Lokasi Event</label>
            <input type="text" className={styles.input} required placeholder="Contoh: Gelora Bung Karno, Jakarta / Online via Zoom"
              value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>Banner Event (Opsional)</label>
            <ImageUpload 
              aspectRatio={21/9} 
              recommendedText="Resolusi optimal 21:9 (contoh: 1260x540)"
              defaultUrl={formData.bannerUrl}
              onUploadSuccess={(url) => setFormData({...formData, bannerUrl: url})}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className={styles.formGroup}>
              <label className={styles.label}>Waktu Mulai Penjualan</label>
              <input type="datetime-local" className={styles.input} required
                value={formData.startDate} onChange={e => setFormData({...formData, startDate: e.target.value})} />
            </div>
            <div className={styles.formGroup}>
              <label className={styles.label}>Waktu Selesai Penjualan</label>
              <input type="datetime-local" className={styles.input} required
                value={formData.endDate} onChange={e => setFormData({...formData, endDate: e.target.value})} />
            </div>
          </div>
        </div>

        <div className={styles.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h2 style={{ fontSize: '1.125rem', fontWeight: 600 }}>Kategori Tiket</h2>
            <Button type="button" variant="secondary" onClick={handleAddCategory}>+ Tambah Kategori</Button>
          </div>

          {categories.map((category, index) => (
            <div key={index} style={{ padding: '1rem', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', marginBottom: '1rem', position: 'relative' }}>
              {categories.length > 1 && (
                <button type="button" onClick={() => handleRemoveCategory(index)}
                  style={{ position: 'absolute', top: '1rem', right: '1rem', color: 'var(--error)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 'bold' }}>
                  Hapus
                </button>
              )}
              <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem' }}>Kategori #{index + 1}</h3>
              
              <div className={styles.formGroup}>
                <label className={styles.label}>Nama Kategori</label>
                <input type="text" className={styles.input} required placeholder="Contoh: VIP, Reguler, Early Bird"
                  value={category.name} onChange={e => handleCategoryChange(index, 'name', e.target.value)} />
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Harga Tiket (Rp)</label>
                  <input type="number" className={styles.input} min="0" required placeholder="0 untuk tiket gratis"
                    value={category.price} onChange={e => handleCategoryChange(index, 'price', e.target.value)} />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Kuota Tiket</label>
                  <input type="number" className={styles.input} min="1" required
                    value={category.totalQuota} onChange={e => handleCategoryChange(index, 'totalQuota', e.target.value)} />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>Deskripsi Kategori (Opsional)</label>
                <input type="text" className={styles.input}
                  value={category.description} onChange={e => handleCategoryChange(index, 'description', e.target.value)} />
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
          <Button type="button" variant="secondary" onClick={() => router.back()}>Batal</Button>
          <Button type="submit" variant="primary" disabled={isLoading}>
            {isLoading ? "Menyimpan..." : "Buat Event (Pending)"}
          </Button>
        </div>
      </form>
    </div>
  );
}
