"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import styles from "@/app/dashboard/page.module.css";
import { Button } from "@/components/ui/Button";
import { ImageUpload } from "@/components/ui/ImageUpload";
import { Trash2, Plus } from "lucide-react";

export default function CreateVotingEventPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    bannerUrl: "",
    startDate: "",
    endDate: "",
  });

  const [categories, setCategories] = useState([
    {
      name: "Umum",
      pricePerVote: "1000",
      candidates: [
        { name: "", description: "", photoUrl: "" },
        { name: "", description: "", photoUrl: "" }
      ]
    }
  ]);

  const handleAddCategory = () => {
    setCategories([
      ...categories,
      {
        name: "",
        pricePerVote: "1000",
        candidates: [
          { name: "", description: "", photoUrl: "" },
          { name: "", description: "", photoUrl: "" }
        ]
      }
    ]);
  };

  const handleRemoveCategory = (catIndex: number) => {
    setCategories(categories.filter((_, i) => i !== catIndex));
  };

  const handleCategoryChange = (catIndex: number, field: string, value: string) => {
    const newCategories = [...categories];
    newCategories[catIndex] = { ...newCategories[catIndex], [field]: value };
    setCategories(newCategories);
  };

  const handleAddCandidate = (catIndex: number) => {
    const newCategories = categories.map((c, i) => i === catIndex ? {
      ...c,
      candidates: [...c.candidates, { name: "", description: "", photoUrl: "" }]
    } : c);
    setCategories(newCategories);
  };

  const handleRemoveCandidate = (catIndex: number, candIndex: number) => {
    const newCategories = categories.map((c, i) => i === catIndex ? {
      ...c,
      candidates: c.candidates.filter((_, idx) => idx !== candIndex)
    } : c);
    setCategories(newCategories);
  };

  const handleCandidateChange = (catIndex: number, candIndex: number, field: string, value: string) => {
    const newCategories = categories.map((c, i) => i === catIndex ? {
      ...c,
      candidates: c.candidates.map((cand, idx) => idx === candIndex ? { ...cand, [field]: value } : cand)
    } : c);
    setCategories(newCategories);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    if (categories.length === 0) {
      setError("Minimal harus ada 1 kategori/grup");
      setIsLoading(false);
      return;
    }

    for (const cat of categories) {
      if (cat.candidates.length < 2) {
        setError(`Kategori ${cat.name || 'tanpa nama'} minimal harus memiliki 2 kandidat`);
        setIsLoading(false);
        return;
      }
    }

    try {
      const res = await fetch("/api/seller/events/voting", {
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
        <h1 className={styles.title}>Buat Event Voting</h1>
        <p className={styles.subtitle}>Isi detail event dan daftar kategori/kandidat Anda</p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className={styles.card} style={{ marginBottom: '2rem' }}>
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
              <label className={styles.label}>Waktu Mulai</label>
              <input type="datetime-local" className={styles.input} required
                value={formData.startDate} onChange={e => setFormData({...formData, startDate: e.target.value})} />
            </div>
            <div className={styles.formGroup}>
              <label className={styles.label}>Waktu Selesai</label>
              <input type="datetime-local" className={styles.input} required
                value={formData.endDate} onChange={e => setFormData({...formData, endDate: e.target.value})} />
            </div>
          </div>
        </div>

        {categories.map((category, catIndex) => (
          <div key={catIndex} className={styles.card} style={{ marginBottom: '2rem', border: '1px solid var(--primary-color)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--primary-color)' }}>
                Grup / Kategori #{catIndex + 1}
              </h2>
              {categories.length > 1 && (
                <Button type="button" variant="secondary" onClick={() => handleRemoveCategory(catIndex)} style={{ color: 'var(--error)' }}>
                  <Trash2 size={16} style={{ marginRight: '0.5rem' }} />
                  Hapus Grup
                </Button>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
              <div className={styles.formGroup}>
                <label className={styles.label}>Nama Grup (misal: Tingkat SD)</label>
                <input type="text" className={styles.input} required
                  value={category.name} onChange={e => handleCategoryChange(catIndex, 'name', e.target.value)} />
              </div>
              <div className={styles.formGroup}>
                <label className={styles.label}>Harga per Vote (Rp)</label>
                <input type="number" className={styles.input} min="1000" required
                  value={category.pricePerVote} onChange={e => handleCategoryChange(catIndex, 'pricePerVote', e.target.value)} />
              </div>
            </div>

            <div style={{ marginTop: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Kandidat untuk {category.name || 'Grup ini'}</h3>
                <Button type="button" variant="secondary" onClick={() => handleAddCandidate(catIndex)}>
                  <Plus size={16} style={{ marginRight: '0.5rem' }} />
                  Tambah Kandidat
                </Button>
              </div>

              {category.candidates.map((candidate, candIndex) => (
                <div key={candIndex} style={{ padding: '1rem', border: '1px dashed var(--border-color)', borderRadius: 'var(--border-radius-md)', marginBottom: '1rem', position: 'relative' }}>
                  {category.candidates.length > 2 && (
                    <button type="button" onClick={() => handleRemoveCandidate(catIndex, candIndex)}
                      style={{ position: 'absolute', top: '1rem', right: '1rem', color: 'var(--error)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 'bold' }}>
                      <Trash2 size={16} />
                    </button>
                  )}
                  
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Nama Kandidat #{candIndex + 1}</label>
                    <input type="text" className={styles.input} required
                      value={candidate.name} onChange={e => handleCandidateChange(catIndex, candIndex, 'name', e.target.value)} />
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Deskripsi Singkat (Opsional)</label>
                    <input type="text" className={styles.input}
                      value={candidate.description} onChange={e => handleCandidateChange(catIndex, candIndex, 'description', e.target.value)} />
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Foto Kandidat (Opsional)</label>
                    <ImageUpload 
                      aspectRatio={1/1} 
                      recommendedText="Resolusi optimal 1:1 (persegi)"
                      defaultUrl={candidate.photoUrl}
                      onUploadSuccess={(url) => handleCandidateChange(catIndex, candIndex, 'photoUrl', url)}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}

        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '2rem' }}>
          <Button type="button" variant="secondary" onClick={handleAddCategory}>
            <Plus size={16} style={{ marginRight: '0.5rem' }} />
            Tambah Grup / Kategori Baru
          </Button>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', position: 'sticky', bottom: '1rem', background: 'var(--bg-color)', padding: '1rem', borderRadius: 'var(--border-radius-md)', boxShadow: '0 -4px 10px rgba(0,0,0,0.1)', zIndex: 10 }}>
          <Button type="button" variant="secondary" onClick={() => router.back()}>Batal</Button>
          <Button type="submit" variant="primary" disabled={isLoading}>
            {isLoading ? "Menyimpan..." : "Buat Event (Pending)"}
          </Button>
        </div>
      </form>
    </div>
  );
}
