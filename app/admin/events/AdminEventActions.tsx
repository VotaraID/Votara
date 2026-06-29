"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

export function AdminEventActions({ eventId, currentStatus = "pending" }: { eventId: string, currentStatus?: string }) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleAction = async (action: 'approve' | 'reject' | 'cancel') => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/events/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId, action }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Gagal memproses");
      }

      router.refresh();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  if (currentStatus === "published") {
    return (
      <Button type="button" variant="danger" onClick={() => handleAction('cancel')} disabled={isLoading}>
        Batalkan Event
      </Button>
    );
  }

  if (currentStatus === "pending") {
    return (
      <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
        <Button type="button" variant="primary" onClick={() => handleAction('approve')} disabled={isLoading}>
          Publish
        </Button>
        <Button type="button" variant="secondary" onClick={() => handleAction('reject')} disabled={isLoading}>
          Tolak
        </Button>
      </div>
    );
  }

  return (
    <span style={{ 
      padding: '0.5rem 1rem', 
      borderRadius: '999px', 
      fontSize: '0.75rem', 
      fontWeight: 600,
      textTransform: 'uppercase',
      backgroundColor: currentStatus === 'rejected' || currentStatus === 'cancelled' ? '#fef2f2' : '#f3f4f6',
      color: currentStatus === 'rejected' || currentStatus === 'cancelled' ? '#ef4444' : '#6b7280'
    }}>
      {currentStatus}
    </span>
  );
}
