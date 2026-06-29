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

interface Candidate {
  id: string;
  name: string;
  description: string | null;
  photoUrl?: string | null;
}

interface VotingFormProps {
  eventId: string;
  pricePerVote: number;
  candidates: Candidate[];
  isLoggedIn: boolean;
}

export function VotingForm({ eventId, pricePerVote, candidates, isLoggedIn }: VotingFormProps) {
  const router = useRouter();
  const [selectedCandidate, setSelectedCandidate] = useState("");
  const [voteCount, setVoteCount] = useState(1);
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<"idle" | "waiting" | "success" | "pending" | "error">("idle");

  const totalCost = voteCount * pricePerVote;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCandidate) {
      setError("Pilih salah satu kandidat terlebih dahulu");
      return;
    }
    setIsLoading(true);
    setError("");
    setPaymentStatus("waiting");

    try {
      // Step 1: Create pending transaction & get Snap token
      const res = await fetch("/api/transactions/voting", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId,
          candidateId: selectedCandidate,
          voteCount,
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
          setSuccess(`Voting berhasil! ${voteCount} suara telah diberikan. Konfirmasi akan dikirim ke email.`);
          setTimeout(() => router.refresh(), 3000);
        },
        onPending: () => {
          paymentCompleted = true;
          setPaymentStatus("pending");
          setSuccess("Pembayaran sedang diproses. Vote akan dihitung setelah pembayaran dikonfirmasi.");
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
    <div style={{ marginTop: '2rem', padding: '1.5rem', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-lg)', border: '2px solid var(--brand-primary)' }}>
      <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1rem' }}>🗳️ Vote Sekarang</h2>
      
      {error && <div style={{ color: 'var(--error)', marginBottom: '1rem', padding: '0.75rem', backgroundColor: 'rgba(239,68,68,0.1)', borderRadius: 'var(--border-radius-md)' }}>{error}</div>}
      {success && <div style={{ color: 'var(--success)', marginBottom: '1rem', padding: '0.75rem', backgroundColor: 'rgba(16,185,129,0.1)', borderRadius: 'var(--border-radius-md)' }}>{success}</div>}

      {!success && (
        <form onSubmit={handleSubmit}>
          {/* Pilih Kandidat */}
          <div className={styles.formGroup}>
            <label className={styles.label}>Pilih Kandidat</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {candidates.map(c => (
                <label key={c.id} style={{
                  display: 'flex', alignItems: 'center', gap: '1rem',
                  padding: '0.75rem 1rem', borderRadius: 'var(--border-radius-md)',
                  border: selectedCandidate === c.id ? '2px solid var(--brand-primary)' : '1px solid var(--border-color)',
                  backgroundColor: selectedCandidate === c.id ? 'rgba(99,102,241,0.05)' : 'var(--bg-primary)',
                  cursor: 'pointer', transition: 'all 0.15s'
                }}>
                  <input
                    type="radio" name="candidate" value={c.id}
                    checked={selectedCandidate === c.id}
                    onChange={() => setSelectedCandidate(c.id)}
                    style={{ accentColor: 'var(--brand-primary)', width: '1.25rem', height: '1.25rem' }}
                  />
                  {c.photoUrl ? (
                    <img src={c.photoUrl} alt={c.name} style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--border-color)' }} />
                  ) : (
                    <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'var(--bg-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', border: '1px solid var(--border-color)' }}>
                      👤
                    </div>
                  )}
                  <div>
                    <div style={{ fontWeight: 600 }}>{c.name}</div>
                    {c.description && <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{c.description}</div>}
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Jumlah Vote */}
          <div className={styles.formGroup}>
            <label className={styles.label}>Jumlah Vote</label>
            <input type="number" className={styles.input} min={1} max={10000} value={voteCount}
              onChange={e => setVoteCount(Math.max(1, parseInt(e.target.value) || 1))} required />
          </div>

          {/* Email (untuk Guest) */}
          <div className={styles.formGroup}>
            <label className={styles.label}>Email {isLoggedIn ? "(Opsional — untuk bukti transaksi)" : "(untuk bukti transaksi)"}</label>
            <input type="email" className={styles.input} value={email}
              onChange={e => setEmail(e.target.value)} placeholder="email@example.com" />
          </div>

          {/* Ringkasan */}
          <div style={{ padding: '1rem', backgroundColor: 'var(--bg-primary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Harga per vote</span>
              <span>Rp {pricePerVote.toLocaleString("id-ID")}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Jumlah vote</span>
              <span>{voteCount.toLocaleString("id-ID")}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '1.125rem', borderTop: '1px solid var(--border-color)', paddingTop: '0.5rem' }}>
              <span>Total Biaya</span>
              <span style={{ color: 'var(--brand-primary)' }}>Rp {totalCost.toLocaleString("id-ID")}</span>
            </div>
          </div>

          <Button type="submit" variant="primary" disabled={isLoading || !selectedCandidate || paymentStatus === "waiting"}>
            {isLoading || paymentStatus === "waiting" ? "Memproses pembayaran..." : `Bayar & Vote (Rp ${totalCost.toLocaleString("id-ID")})`}
          </Button>
        </form>
      )}
    </div>
  );
}
