"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";

interface AdminKycActionsProps {
  kycId: string;
}

export function AdminKycActions({ kycId }: AdminKycActionsProps) {
  const [loading, setLoading] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [showRejectForm, setShowRejectForm] = useState(false);

  const handleAction = async (action: "approve" | "reject") => {
    if (action === "reject" && !rejectionReason) {
      alert("Alasan penolakan wajib diisi");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/admin/kyc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kycId, action, rejectionReason: action === "reject" ? rejectionReason : null }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Terjadi kesalahan");
      }

      window.location.reload();
    } catch (err: any) {
      alert(err.message);
      setLoading(false);
    }
  };

  if (showRejectForm) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <input
          type="text"
          placeholder="Alasan penolakan (misal: Foto KTP buram)"
          value={rejectionReason}
          onChange={(e) => setRejectionReason(e.target.value)}
          style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
        />
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Button variant="danger" onClick={() => handleAction("reject")} disabled={loading}>
            {loading ? "Memproses..." : "Konfirmasi Tolak"}
          </Button>
          <Button variant="secondary" onClick={() => setShowRejectForm(false)} disabled={loading}>
            Batal
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", gap: "1rem" }}>
      <Button onClick={() => handleAction("approve")} disabled={loading}>
        {loading ? "Memproses..." : "Setujui KYC"}
      </Button>
      <Button variant="danger" onClick={() => setShowRejectForm(true)} disabled={loading}>
        Tolak KYC
      </Button>
    </div>
  );
}
