"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

export function AdminSellerActions({ sellerId }: { sellerId: string }) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleAction = async (action: 'approve' | 'reject') => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/sellers/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sellerId, action }),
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

  return (
    <div style={{ display: 'flex', gap: '0.5rem' }}>
      <Button 
        type="button" 
        variant="primary" 
        onClick={() => handleAction('approve')}
        disabled={isLoading}
      >
        Setujui
      </Button>
      <Button 
        type="button" 
        variant="secondary" 
        onClick={() => handleAction('reject')}
        disabled={isLoading}
      >
        Tolak
      </Button>
    </div>
  );
}
