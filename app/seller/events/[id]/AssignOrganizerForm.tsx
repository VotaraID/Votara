"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";

interface AssignOrganizerFormProps {
  eventId: string;
  availableOrganizers: Array<{
    id: string;
    user: { fullName: string; email: string };
  }>;
}

export function AssignOrganizerForm({ eventId, availableOrganizers }: AssignOrganizerFormProps) {
  const [selectedOrganizerId, setSelectedOrganizerId] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrganizerId) return;

    setLoading(true);
    try {
      const res = await fetch(`/api/seller/events/${eventId}/organizers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizerId: selectedOrganizerId }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Gagal menugaskan organizer");
      }

      window.location.reload();
    } catch (err: any) {
      alert(err.message);
      setLoading(false);
    }
  };

  if (availableOrganizers.length === 0) {
    return (
      <div style={{ padding: '1rem', backgroundColor: '#f3f4f6', color: '#4b5563', borderRadius: '8px', fontSize: '0.9rem' }}>
        Tidak ada organizer yang tersedia untuk ditugaskan. Silakan buat akun organizer baru di menu Manajemen Organizer.
      </div>
    );
  }

  return (
    <form onSubmit={handleAssign} style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'flex-end' }}>
      <div style={{ flex: '1 1 250px', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <label style={{ fontSize: '0.9rem', fontWeight: 600 }}>Pilih Organizer untuk Ditugaskan</label>
        <select 
          required
          value={selectedOrganizerId}
          onChange={(e) => setSelectedOrganizerId(e.target.value)}
          disabled={loading}
          style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)' }}
        >
          <option value="" disabled>-- Pilih Organizer --</option>
          {availableOrganizers.map(org => (
            <option key={org.id} value={org.id}>
              {org.user.fullName} ({org.user.email})
            </option>
          ))}
        </select>
      </div>
      <Button type="submit" disabled={loading || !selectedOrganizerId} style={{ height: '45px' }}>
        {loading ? "Menugaskan..." : "Tugaskan"}
      </Button>
    </form>
  );
}
