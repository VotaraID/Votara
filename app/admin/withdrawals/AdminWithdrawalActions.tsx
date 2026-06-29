"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { UploadCloud, FileImage, AlertCircle } from "lucide-react";

interface AdminWithdrawalActionsProps {
  withdrawalId: string;
}

export function AdminWithdrawalActions({ withdrawalId }: AdminWithdrawalActionsProps) {
  const [loading, setLoading] = useState(false);
  
  // Reject Modal State
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejectError, setRejectError] = useState("");

  // Approve Modal State
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [approveError, setApproveError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      setRejectError("Alasan penolakan wajib diisi");
      return;
    }
    
    setLoading(true);
    setRejectError("");
    
    try {
      const res = await fetch("/api/admin/withdrawals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ withdrawalId, action: "reject", rejectionReason }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Terjadi kesalahan");
      }

      window.location.reload();
    } catch (err: any) {
      setRejectError(err.message);
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    if (!proofFile) {
      setApproveError("Anda wajib mengunggah foto bukti transfer");
      return;
    }

    setLoading(true);
    setApproveError("");

    try {
      // 1. Upload the image first
      const formData = new FormData();
      formData.append("file", proofFile);

      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!uploadRes.ok) {
        const data = await uploadRes.json();
        throw new Error(data.error || "Gagal mengunggah gambar bukti transfer");
      }

      const uploadData = await uploadRes.json();
      const transferProofUrl = uploadData.url;

      // 2. Submit approval with proof URL
      const res = await fetch("/api/admin/withdrawals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ withdrawalId, action: "approve", transferProofUrl }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Terjadi kesalahan saat menyetujui");
      }

      window.location.reload();
    } catch (err: any) {
      setApproveError(err.message);
      setLoading(false);
    }
  };

  return (
    <>
      <div style={{ display: "flex", gap: "1rem" }}>
        <Button onClick={() => setShowApproveModal(true)} disabled={loading}>
          Setujui & Unggah Bukti
        </Button>
        <Button variant="danger" onClick={() => setShowRejectModal(true)} disabled={loading}>
          Tolak & Kembalikan
        </Button>
      </div>

      {/* Reject Modal */}
      <Modal isOpen={showRejectModal} onClose={() => !loading && setShowRejectModal(false)} title="Tolak Penarikan Dana">
        <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)", marginBottom: "1rem" }}>
          Masukkan alasan penolakan. Saldo akan otomatis dikembalikan ke Wallet pengguna.
        </p>
        <textarea
          placeholder="Alasan penolakan (misal: Nomor rekening tidak valid)"
          value={rejectionReason}
          onChange={(e) => setRejectionReason(e.target.value)}
          rows={4}
          style={{ width: "100%", padding: "0.75rem", borderRadius: "6px", border: "1px solid var(--border-color)", backgroundColor: "var(--bg-secondary)", color: "var(--text-primary)", resize: "vertical" }}
        />
        {rejectError && <p style={{ color: "var(--error)", fontSize: "0.875rem", marginTop: "0.5rem" }}>{rejectError}</p>}
        <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end", marginTop: "1.5rem" }}>
          <Button variant="secondary" onClick={() => setShowRejectModal(false)} disabled={loading}>Batal</Button>
          <Button variant="danger" onClick={handleReject} disabled={loading}>{loading ? "Memproses..." : "Konfirmasi Tolak"}</Button>
        </div>
      </Modal>

      {/* Approve Modal */}
      <Modal isOpen={showApproveModal} onClose={() => !loading && setShowApproveModal(false)} title="Konfirmasi Transfer Dana">
        <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)", marginBottom: "1.5rem" }}>
          Pastikan Anda telah benar-benar melakukan transfer dana ke rekening tujuan pengguna sebelum menyetujui. 
          Anda wajib mengunggah bukti transfer sebagai dokumentasi yang akan dikirim ke email pengguna.
        </p>

        <div 
          onClick={() => fileInputRef.current?.click()}
          style={{ border: "2px dashed var(--border-color)", borderRadius: "8px", padding: "2rem", display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem", cursor: "pointer", backgroundColor: proofFile ? "rgba(99, 102, 241, 0.05)" : "transparent", transition: "all 0.2s" }}
        >
          {proofFile ? (
            <>
              <div style={{ padding: "1rem", backgroundColor: "var(--brand-primary)", borderRadius: "50%", color: "white" }}><FileImage size={32} /></div>
              <div style={{ textAlign: "center" }}>
                <p style={{ margin: 0, fontWeight: 600 }}>{proofFile.name}</p>
                <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "0.25rem" }}>Klik untuk mengubah gambar</p>
              </div>
            </>
          ) : (
            <>
              <div style={{ padding: "1rem", backgroundColor: "var(--bg-secondary)", borderRadius: "50%", color: "var(--text-secondary)" }}><UploadCloud size={32} /></div>
              <div style={{ textAlign: "center" }}>
                <p style={{ margin: 0, fontWeight: 600, color: "var(--brand-primary)" }}>Pilih Foto Bukti Transfer</p>
                <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "0.25rem" }}>Mendukung JPEG, PNG, WEBP (Maks 2MB)</p>
              </div>
            </>
          )}
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={(e) => setProofFile(e.target.files?.[0] || null)} 
            accept="image/jpeg, image/png, image/webp" 
            style={{ display: "none" }} 
          />
        </div>

        {approveError && <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--error)", backgroundColor: "rgba(239, 68, 68, 0.1)", padding: "0.75rem", borderRadius: "6px", marginTop: "1rem" }}><AlertCircle size={18} /> <span style={{ fontSize: "0.875rem" }}>{approveError}</span></div>}

        <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end", marginTop: "1.5rem" }}>
          <Button variant="secondary" onClick={() => setShowApproveModal(false)} disabled={loading}>Batal</Button>
          <Button onClick={handleApprove} disabled={loading || !proofFile}>{loading ? "Mengunggah..." : "Tandai Telah Ditransfer"}</Button>
        </div>
      </Modal>
    </>
  );
}
