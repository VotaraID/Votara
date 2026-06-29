"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import styles from "@/app/dashboard/page.module.css";

declare global {
  interface Window {
    snap: {
      pay: (token: string, options: {
        onSuccess?: (result: any) => void;
        onPending?: (result: any) => void;
        onError?: (result: any) => void;
        onClose?: () => void;
      }) => void;
    };
  }
}

interface Category {
  id: string;
  name: string;
  description: string | null;
  price: number;
  totalQuota: number;
  soldCount: number;
}

interface TicketPurchaseFormProps {
  eventId: string;
  categories: Category[];
}

export function TicketPurchaseForm({ eventId, categories }: TicketPurchaseFormProps) {
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<"idle" | "waiting" | "success" | "pending" | "error">("idle");

  const selected = categories.find(c => c.id === selectedCategory);
  const totalCost = selected ? quantity * selected.price : 0;
  const remaining = selected ? selected.totalQuota - selected.soldCount : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCategory) {
      setError("Pilih kategori tiket terlebih dahulu");
      return;
    }
    setIsLoading(true);
    setError("");
    setPaymentStatus("waiting");

    try {
      // Step 1: Create pending transaction & get Snap token
      const res = await fetch("/api/transactions/ticket", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId,
          categoryId: selectedCategory,
          quantity,
          email: email || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal membuat transaksi");

      // Step 2: Open Midtrans Snap popup
      if (!window.snap) {
        throw new Error("Payment gateway belum siap. Coba muat ulang halaman.");
      }

      let paymentCompleted = false;

      window.snap.pay(data.snapToken, {
        onSuccess: () => {
          paymentCompleted = true;
          setPaymentStatus("success");
          setSuccess(`Pembayaran berhasil! ${quantity} tiket "${selected?.name}" telah dibeli. E-Ticket akan dikirim ke email.`);
          setTimeout(() => router.refresh(), 3000);
        },
        onPending: () => {
          paymentCompleted = true;
          setPaymentStatus("pending");
          setSuccess("Pembayaran sedang diproses. E-Ticket akan dikirim setelah pembayaran dikonfirmasi.");
          setTimeout(() => router.refresh(), 3000);
        },
        onError: () => {
          setPaymentStatus("idle");
          setError("Pembayaran gagal. Silakan coba lagi.");
        },
        onClose: () => {
          if (!paymentCompleted) {
            setPaymentStatus("idle");
            setError("Pembayaran dibatalkan. Anda dapat mencoba lagi.");
          }
        },
      });
    } catch (err: any) {
      setError(err.message);
      setPaymentStatus("idle");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ marginTop: '2rem', padding: '1.5rem', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-lg)', border: '2px solid var(--success)' }}>
      <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1rem' }}>🎫 Beli Tiket</h2>
      
      {error && <div style={{ color: 'var(--error)', marginBottom: '1rem', padding: '0.75rem', backgroundColor: 'rgba(239,68,68,0.1)', borderRadius: 'var(--border-radius-md)' }}>{error}</div>}
      {success && <div style={{ color: 'var(--success)', marginBottom: '1rem', padding: '0.75rem', backgroundColor: 'rgba(16,185,129,0.1)', borderRadius: 'var(--border-radius-md)' }}>{success}</div>}

      {!success && (
        <form onSubmit={handleSubmit}>
          {/* Pilih Kategori */}
          <div className={styles.formGroup}>
            <label className={styles.label}>Pilih Kategori Tiket</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {categories.map(c => {
                const left = c.totalQuota - c.soldCount;
                const isSoldOut = left <= 0;
                return (
                  <label key={c.id} style={{
                    display: 'flex', alignItems: 'center', gap: '0.75rem',
                    padding: '0.75rem 1rem', borderRadius: 'var(--border-radius-md)',
                    border: selectedCategory === c.id ? '2px solid var(--success)' : '1px solid var(--border-color)',
                    backgroundColor: isSoldOut ? 'var(--bg-secondary)' : selectedCategory === c.id ? 'rgba(16,185,129,0.05)' : 'var(--bg-primary)',
                    cursor: isSoldOut ? 'not-allowed' : 'pointer', opacity: isSoldOut ? 0.5 : 1, transition: 'all 0.15s'
                  }}>
                    <input type="radio" name="category" value={c.id}
                      checked={selectedCategory === c.id}
                      onChange={() => setSelectedCategory(c.id)}
                      disabled={isSoldOut}
                      style={{ accentColor: 'var(--success)' }}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ fontWeight: 600 }}>{c.name}</span>
                        <span style={{ fontWeight: 700, color: 'var(--success)' }}>
                          {c.price > 0 ? `Rp ${c.price.toLocaleString("id-ID")}` : 'GRATIS'}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        Sisa: {left} tiket {isSoldOut && '(HABIS)'}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Jumlah */}
          <div className={styles.formGroup}>
            <label className={styles.label}>Jumlah Tiket (Maks. 10)</label>
            <input type="number" className={styles.input} min={1} max={Math.min(10, remaining)} value={quantity}
              onChange={e => setQuantity(Math.max(1, Math.min(10, parseInt(e.target.value) || 1)))} required />
          </div>

          {/* Email */}
          <div className={styles.formGroup}>
            <label className={styles.label}>Email Penerima Tiket</label>
            <input type="email" className={styles.input} value={email}
              onChange={e => setEmail(e.target.value)} required placeholder="email@example.com" />
          </div>

          {/* Ringkasan */}
          {selected && (
            <div style={{ padding: '1rem', backgroundColor: 'var(--bg-primary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Kategori</span>
                <span>{selected.name}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Harga satuan</span>
                <span>Rp {selected.price.toLocaleString("id-ID")}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Jumlah</span>
                <span>{quantity}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '1.125rem', borderTop: '1px solid var(--border-color)', paddingTop: '0.5rem' }}>
                <span>Total Biaya</span>
                <span style={{ color: 'var(--success)' }}>Rp {totalCost.toLocaleString("id-ID")}</span>
              </div>
            </div>
          )}

          <Button type="submit" variant="primary" disabled={isLoading || !selectedCategory || paymentStatus === "waiting"}>
            {isLoading || paymentStatus === "waiting" ? "Memproses pembayaran..." : `Bayar (Rp ${totalCost.toLocaleString("id-ID")})`}
          </Button>
        </form>
      )}
    </div>
  );
}
