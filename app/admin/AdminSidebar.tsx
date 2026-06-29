"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "../dashboard/layout.module.css";
import { BarChart3, Users, CalendarCheck, ArrowLeft, Settings, Menu, X, History, ChevronLeft, ChevronRight } from "lucide-react";

export function AdminSidebar({ role = "admin" }: { role?: string }) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);

  const navItems = [
    { href: "/admin/overview", label: "Statistik Platform", icon: BarChart3 },
    { href: "/admin/transactions", label: "Semua Transaksi", icon: Users },
    { href: "/admin/sellers", label: "Persetujuan Seller", icon: Users },
    { href: "/admin/events", label: "Persetujuan Event", icon: CalendarCheck },
    { href: "/admin/kyc", label: "Review KYC", icon: Users },
    { href: "/admin/withdrawals", label: "Pencairan Dana", icon: Users },
  ];

  if (role === "superadmin") {
    navItems.push({ href: "/admin/users", label: "Manajemen Pengguna", icon: Users });
    navItems.push({ href: "/admin/events?status=all", label: "Manajemen Event", icon: CalendarCheck });
    navItems.push({ href: "/admin/settings", label: "Pengaturan Global", icon: Settings });
    navItems.push({ href: "/admin/audit-logs", label: "Log Aktivitas", icon: History });
  }

  return (
    <>
      <button 
        className={styles.mobileMenuBtn} 
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Toggle Menu"
      >
        {isOpen ? <X size={20} /> : <Menu size={20} />}
        <span style={{ marginLeft: '0.5rem' }}>Menu Admin</span>
      </button>

      <aside className={`${styles.sidebar} ${isOpen ? styles.sidebarOpen : ""} ${isMinimized ? styles.sidebarMinimized : ""}`}>
        <button 
          className={styles.collapseBtn}
          onClick={() => setIsMinimized(!isMinimized)}
          aria-label={isMinimized ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isMinimized ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>

        <div className={styles.sidebarScroll}>
          <div style={{ 
            padding: isMinimized ? '0' : '0 1rem', 
            marginBottom: '1rem', 
            fontWeight: 700, 
            color: 'var(--text-primary)',
            textAlign: isMinimized ? 'center' : 'left',
            fontSize: isMinimized ? '0.7rem' : '1rem',
            transition: 'all 0.2s ease',
            whiteSpace: isMinimized ? 'normal' : 'nowrap',
            wordBreak: 'break-word'
          }}>
            {isMinimized ? 'ADMIN' : 'ADMIN PANEL'}
          </div>
          {navItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.navItem} ${isActive ? styles.active : ""}`}
                style={isActive ? { backgroundColor: 'var(--text-primary)', color: 'var(--bg-primary)' } : {}}
                title={isMinimized ? item.label : undefined}
              >
                <Icon size={18} />
                <span className={`${styles.navLabel} ${isMinimized ? styles.labelHidden : ""}`}>
                  {item.label}
                </span>
              </Link>
            );
          })}
          
          <div style={{ marginTop: 'auto', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
            <Link href="/dashboard" className={styles.navItem} title={isMinimized ? "Kembali ke Dashboard" : undefined}>
              <ArrowLeft size={18} />
              <span className={`${styles.navLabel} ${isMinimized ? styles.labelHidden : ""}`}>
                Kembali ke Dashboard
              </span>
            </Link>
          </div>
        </div>
      </aside>
    </>
  );
}
