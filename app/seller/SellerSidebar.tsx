"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, BarChart, CalendarDays, Users, PlusCircle, History, ShieldCheck, ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import styles from "../dashboard/layout.module.css";

const navItems = [
  { href: "/seller", label: "Ringkasan Bisnis", icon: BarChart },
  { href: "/seller/events", label: "Manajemen Event", icon: CalendarDays },
  { href: "/seller/organizers", label: "Manajemen Organizer", icon: Users },
  { href: "/seller/events/create", label: "Buat Event Baru", icon: PlusCircle },
  { href: "/seller/transactions", label: "Riwayat Transaksi", icon: History },
  { href: "/seller/kyc", label: "Verifikasi KYC", icon: ShieldCheck },
];

export function SellerSidebar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);

  return (
    <>
      <button 
        className={styles.mobileMenuBtn} 
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Toggle Menu"
      >
        {isOpen ? <X size={20} /> : <Menu size={20} />}
        <span style={{ marginLeft: '0.5rem' }}>Menu Seller</span>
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
            color: 'var(--success)',
            textAlign: isMinimized ? 'center' : 'left',
            fontSize: isMinimized ? '0.7rem' : '1rem',
            transition: 'all 0.2s ease',
            whiteSpace: isMinimized ? 'normal' : 'nowrap',
            wordBreak: 'break-word'
          }}>
            {isMinimized ? 'SELLER' : 'SELLER DASHBOARD'}
          </div>

          {navItems.map((item) => {
            const isActive = item.href === '/seller' 
              ? pathname === '/seller' 
              : (pathname === item.href || pathname.startsWith(item.href + '/'));
            const isStrictActive = item.href === '/seller/events' ? pathname === '/seller/events' : isActive;
            const Icon = item.icon;
            
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.navItem} ${isStrictActive ? styles.active : ""}`}
                style={isStrictActive ? { backgroundColor: 'var(--success)' } : {}}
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
            <Link href="/dashboard" className={styles.navItem} title={isMinimized ? "Kembali ke Mode Buyer" : undefined}>
              <ArrowLeft size={18} />
              <span className={`${styles.navLabel} ${isMinimized ? styles.labelHidden : ""}`}>
                Kembali ke Buyer
              </span>
            </Link>
          </div>
        </div>
      </aside>
    </>
  );
}
