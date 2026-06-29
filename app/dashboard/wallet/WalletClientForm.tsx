"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";

interface WalletClientFormProps {
  maxBalance: number;
  role: string;
  kycStatus: string | null;
  bankName: string | null;
  bankAccountNumber: string | null;
}

export function WalletClientForm({ maxBalance, role, kycStatus, bankName, bankAccountNumber }: WalletClientFormProps) {
  const [amount, setAmount] = useState("");
  const [bName, setBName] = useState(bankName || "");
  const [bAccount, setBAccount] = useState(bankAccountNumber || "");
  const [accountName, setAccountName] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const isSeller = role === "seller";
  const canWithdraw = !isSeller || kycStatus === "approved";
  const isBalanceEnough = maxBalance >= 50000;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWithdraw || !isBalanceEnough) return;
    
    setLoading(true);
    setMessage(null);

    try {
      const res = await fetch("/api/wallet/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: Number(amount),
          bankName: bName,
          bankAccountNumber: bAccount,
          accountHolderName: accountName
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengajukan penarikan");

      setMessage({ type: 'success', text: "Pengajuan berhasil dikirim!" });
      setTimeout(() => window.location.reload(), 2000);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
      setLoading(false);
    }
  };

  if (!canWithdraw) {
    return (
      <div style={{ padding: '1rem', backgroundColor: 'var(--error-light, #fef2f2)', color: 'var(--error, #ef4444)', borderRadius: '8px', border: '1px solid #fecaca', fontSize: '0.9rem' }}>
        Anda harus menyelesaikan <strong>Verifikasi KYC</strong> terlebih dahulu sebelum dapat melakukan penarikan dana. Silakan ke menu Verifikasi KYC.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {message && (
        <div style={{ padding: '0.75rem', backgroundColor: message.type === 'success' ? 'var(--success-light, #ecfdf5)' : 'var(--error-light, #fef2f2)', color: message.type === 'success' ? 'var(--success, #10b981)' : 'var(--error, #ef4444)', borderRadius: '8px', fontSize: '0.9rem' }}>
          {message.text}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <label style={{ fontSize: '0.9rem', fontWeight: 600 }}>Jumlah Penarikan (Min. Rp 50.000)</label>
        <input 
          type="number" 
          placeholder="0" 
          min="50000" 
          max={maxBalance}
          required
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          disabled={!isBalanceEnough || loading}
          style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)' }}
        />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <label style={{ fontSize: '0.9rem', fontWeight: 600 }}>Nama Bank</label>
        <input 
          type="text" 
          placeholder="BCA / Mandiri / BNI" 
          required
          value={bName}
          onChange={(e) => setBName(e.target.value)}
          disabled={loading}
          style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)' }}
        />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <label style={{ fontSize: '0.9rem', fontWeight: 600 }}>Nomor Rekening</label>
        <input 
          type="text" 
          placeholder="1234567890" 
          required
          value={bAccount}
          onChange={(e) => setBAccount(e.target.value)}
          disabled={loading}
          style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)' }}
        />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <label style={{ fontSize: '0.9rem', fontWeight: 600 }}>Nama Pemilik Rekening</label>
        <input 
          type="text" 
          placeholder="Sesuai buku tabungan" 
          required
          value={accountName}
          onChange={(e) => setAccountName(e.target.value)}
          disabled={loading}
          style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)' }}
        />
      </div>
      
      <div style={{ marginTop: '1rem' }}>
        <Button type="submit" disabled={!isBalanceEnough || loading}>
          {loading ? "Memproses..." : "Tarik Saldo"}
        </Button>
        {!isBalanceEnough && (
          <p style={{ fontSize: '0.875rem', color: 'var(--error, #ef4444)', marginTop: '0.5rem' }}>
            Saldo Anda belum mencapai batas minimum penarikan.
          </p>
        )}
      </div>
    </form>
  );
}
