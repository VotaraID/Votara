"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";

interface AdminSettingsFormProps {
  initialData: {
    voting: number;
    ticket: number;
  };
}

export function AdminSettingsForm({ initialData }: AdminSettingsFormProps) {
  const [votingCommission, setVotingCommission] = useState(initialData.voting.toString());
  const [ticketCommission, setTicketCommission] = useState(initialData.ticket.toString());
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent, type: "voting" | "ticket") => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const percentage = type === "voting" ? parseFloat(votingCommission) : parseFloat(ticketCommission);
      
      const res = await fetch("/api/admin/settings/commission", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, percentage }),
      });

      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan pengaturan");
      
      setMessage({ type: 'success', text: `Komisi ${type === 'voting' ? 'E-Voting' : 'E-Tiket'} berhasil diperbarui!` });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
      // Auto dismiss message
      setTimeout(() => setMessage(null), 3000);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {message && (
        <div style={{ 
          padding: '0.75rem 1rem', 
          borderRadius: '8px', 
          backgroundColor: message.type === 'success' ? 'var(--success-light, #ecfdf5)' : 'var(--error-light, #fef2f2)',
          color: message.type === 'success' ? 'var(--success, #10b981)' : 'var(--error, #ef4444)',
          border: `1px solid ${message.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
          fontSize: '0.9rem'
        }}>
          {message.text}
        </div>
      )}

      {/* Voting Commission */}
      <form onSubmit={(e) => handleSubmit(e, "voting")} style={{ display: 'flex', alignItems: 'flex-end', gap: '1rem' }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <label style={{ fontSize: '0.9rem', fontWeight: 600 }}>Komisi E-Voting (%)</label>
          <input
            type="number"
            step="0.1"
            min="0"
            max="100"
            value={votingCommission}
            onChange={(e) => setVotingCommission(e.target.value)}
            style={{
              padding: '0.75rem 1rem',
              borderRadius: '8px',
              border: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-primary)',
              color: 'var(--text-primary)',
              width: '100%',
              fontSize: '1rem'
            }}
            required
          />
        </div>
        <Button type="submit" disabled={loading} style={{ height: '45px' }}>
          Simpan Voting
        </Button>
      </form>

      {/* Ticket Commission */}
      <form onSubmit={(e) => handleSubmit(e, "ticket")} style={{ display: 'flex', alignItems: 'flex-end', gap: '1rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <label style={{ fontSize: '0.9rem', fontWeight: 600 }}>Komisi E-Tiket (%)</label>
          <input
            type="number"
            step="0.1"
            min="0"
            max="100"
            value={ticketCommission}
            onChange={(e) => setTicketCommission(e.target.value)}
            style={{
              padding: '0.75rem 1rem',
              borderRadius: '8px',
              border: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-primary)',
              color: 'var(--text-primary)',
              width: '100%',
              fontSize: '1rem'
            }}
            required
          />
        </div>
        <Button type="submit" disabled={loading} style={{ height: '45px' }}>
          Simpan Tiket
        </Button>
      </form>
    </div>
  );
}
