import { prisma } from "@/lib/prisma";
import styles from "@/app/dashboard/page.module.css";
import AdminAnalyticsClient from "./AdminAnalyticsClient";

export default async function AdminOverviewPage() {
  const [totalUsers, totalSellers, pendingSellers, totalEvents, pendingEvents, publishedEvents, totalTransactions] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { role: "seller" } }),
    prisma.sellerProfile.count({ where: { applicationStatus: "pending" } }),
    prisma.event.count(),
    prisma.event.count({ where: { status: "pending" } }),
    prisma.event.count({ where: { status: "published" } }),
    prisma.transaction.count({ where: { paymentStatus: "paid" } }),
  ]);

  const rawTransactions = await prisma.transaction.findMany({
    where: { paymentStatus: "paid" },
    include: { event: { select: { title: true } } },
    orderBy: { createdAt: 'desc' }
  });

  const transactions = rawTransactions.map(tx => ({
    id: tx.id,
    amount: Number(tx.amount),
    commissionAmount: Number(tx.commissionAmount),
    sellerNetAmount: Number(tx.sellerNetAmount),
    createdAt: tx.createdAt.toISOString(),
    eventId: tx.eventId,
    eventTitle: tx.event.title
  }));

  return (
    <div className="animate-fade-in">
      <div className={styles.header}>
        <h1 className={styles.title}>Dashboard Admin</h1>
        <p className={styles.subtitle}>Statistik keseluruhan platform Votara</p>
      </div>

      <div className={styles.statRow}>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Total Pengguna</span>
          <span className={styles.statValue}>{totalUsers}</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Seller Aktif</span>
          <span className={styles.statValue} style={{ color: 'var(--success)' }}>{totalSellers}</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Seller Pending</span>
          <span className={styles.statValue} style={{ color: '#f59e0b' }}>{pendingSellers}</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Total Event</span>
          <span className={styles.statValue}>{totalEvents}</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Event Published</span>
          <span className={styles.statValue} style={{ color: 'var(--success)' }}>{publishedEvents}</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Event Pending</span>
          <span className={styles.statValue} style={{ color: '#f59e0b' }}>{pendingEvents}</span>
        </div>
      </div>

      <AdminAnalyticsClient transactions={transactions} />
    </div>
  );
}
