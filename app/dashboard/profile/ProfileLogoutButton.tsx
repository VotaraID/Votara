"use client";

import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function ProfileLogoutButton() {
  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/";
  };

  return (
    <Button 
      variant="secondary" 
      fullWidth 
      onClick={handleLogout}
      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', color: 'var(--error)', borderColor: 'var(--error)' }}
    >
      <LogOut size={18} />
      <span style={{ fontWeight: 600 }}>Keluar dari Akun</span>
    </Button>
  );
}
