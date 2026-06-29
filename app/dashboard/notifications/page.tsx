import { verifySession } from "@/lib/auth";
import { redirect } from "next/navigation";
import styles from "../page.module.css";
import { Bell } from "lucide-react";

import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { id } from "date-fns/locale";

export default async function NotificationsPage() {
  const session = await verifySession();
  if (!session) redirect("/login");

  const notifications = await prisma.notification.findMany({
    where: { userId: session.userId },
    orderBy: { createdAt: "desc" },
    take: 20
  });

  // Mark all as read when visited
  if (notifications.some(n => !n.isRead)) {
    await prisma.notification.updateMany({
      where: { userId: session.userId, isRead: false },
      data: { isRead: true }
    });
  }

  return (
    <div className="animate-fade-in">
      <div className={styles.header}>
        <h1 className={styles.title}>Notifikasi</h1>
        <p className={styles.subtitle}>Pemberitahuan transaksi, tiket, dan info terbaru</p>
      </div>

      {notifications.length === 0 ? (
        <div className={styles.card} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '4rem 2rem', textAlign: 'center', backgroundColor: 'var(--bg-primary)', border: 'none', borderRadius: 'var(--border-radius-lg)' }}>
          <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '1.5rem', borderRadius: '50%', marginBottom: '1.5rem' }}>
            <Bell size={48} color="var(--text-tertiary)" />
          </div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Belum ada notifikasi baru</h2>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '400px' }}>
            Semua pemberitahuan tentang transaksi, riwayat tiket yang telah digunakan, dan pembaruan sistem akan muncul di sini.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {notifications.map((notif) => (
            <Link 
              key={notif.id} 
              href={notif.linkUrl || "#"} 
              className={styles.card} 
              style={{ 
                textDecoration: 'none', 
                color: 'inherit',
                display: 'flex',
                gap: '1rem',
                alignItems: 'flex-start',
                padding: '1.25rem',
                backgroundColor: notif.isRead ? 'var(--bg-primary)' : 'rgba(99, 102, 241, 0.05)',
                borderLeft: notif.isRead ? 'none' : '4px solid var(--brand-primary)',
                transition: 'all 0.2s'
              }}
            >
              <div style={{ 
                backgroundColor: notif.isRead ? 'var(--bg-secondary)' : 'rgba(99, 102, 241, 0.1)', 
                padding: '0.75rem', 
                borderRadius: '50%',
                color: notif.isRead ? 'var(--text-secondary)' : 'var(--brand-primary)'
              }}>
                <Bell size={20} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.25rem' }}>
                  <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: notif.isRead ? 500 : 600, color: 'var(--text-primary)' }}>
                    {notif.title}
                  </h3>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    {formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true, locale: id })}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  {notif.message}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
