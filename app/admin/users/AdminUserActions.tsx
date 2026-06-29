"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { AlertCircle } from "lucide-react";

interface AdminUserActionsProps {
  userId: string;
  currentRole: string;
  currentStatus: string;
  isSelf: boolean;
}

export function AdminUserActions({ userId, currentRole, currentStatus, isSelf }: AdminUserActionsProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [pendingAction, setPendingAction] = useState<string | null>(null);

  const executeAction = async () => {
    if (!pendingAction) return;
    
    setLoading(true);
    setError("");
    
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, action: pendingAction }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Terjadi kesalahan");
      }

      window.location.reload();
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
      setPendingAction(null);
    }
  };

  const getConfirmText = () => {
    switch (pendingAction) {
      case "suspend": return "Yakin ingin mensuspend user ini?";
      case "activate": return "Yakin ingin mengaktifkan kembali user ini?";
      case "promote_admin": return "Yakin ingin menjadikan user ini Admin?";
      case "demote_admin": return "Yakin ingin mencabut hak Admin user ini?";
      default: return "Yakin ingin melakukan aksi ini?";
    }
  };

  if (isSelf) {
    return <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>You</span>;
  }

  return (
    <>
      <div style={{ display: "flex", gap: "0.5rem", justifyContent: "flex-end", flexWrap: "wrap", alignItems: "center" }}>
        {error && <span style={{ color: "var(--error)", fontSize: "0.75rem", display: "flex", alignItems: "center", gap: "0.25rem" }}><AlertCircle size={12} /> Error</span>}
        
        {currentStatus === "active" ? (
          <Button variant="danger" onClick={() => setPendingAction("suspend")} disabled={loading} style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem', height: 'auto' }}>
            Suspend
          </Button>
        ) : (
          <Button variant="secondary" onClick={() => setPendingAction("activate")} disabled={loading} style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem', height: 'auto' }}>
            Activate
          </Button>
        )}

        {currentRole === "admin" ? (
          <Button variant="secondary" onClick={() => setPendingAction("demote_admin")} disabled={loading} style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem', height: 'auto' }}>
            Demote Admin
          </Button>
        ) : (
          <Button variant="primary" onClick={() => setPendingAction("promote_admin")} disabled={loading} style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem', height: 'auto' }}>
            Jadikan Admin
          </Button>
        )}
      </div>

      <ConfirmModal
        isOpen={!!pendingAction}
        onClose={() => setPendingAction(null)}
        onConfirm={executeAction}
        title="Konfirmasi Aksi"
        message={getConfirmText()}
        isDanger={pendingAction === "suspend" || pendingAction === "demote_admin"}
        isLoading={loading}
      />
    </>
  );
}
