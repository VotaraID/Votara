import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import styles from "../dashboard/page.module.css";
import { redirect } from "next/navigation";
import SellerAnalyticsClient from "./SellerAnalyticsClient";

export default async function SellerOverviewPage() {
  const session = await verifySession();
  if (!session) redirect("/login");

  const seller = await prisma.sellerProfile.findUnique({
    where: { userId: session.userId },
    include: { events: true }
  });

  if (!seller) redirect("/dashboard");

  const totalEvents = seller.events.length;
  const activeEvents = seller.events.filter(e => e.status === "published").length;
  const pendingEvents = seller.events.filter(e => e.status === "pending").length;

  const rawTransactions = await prisma.transaction.findMany({
    where: {
      event: { sellerId: seller.id },
      paymentStatus: "paid"
    },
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
        <h1 className={styles.title}>Ringkasan Bisnis</h1>
        <p className={styles.subtitle}>{seller.brandName} - Pantau performa event Anda</p>
      </div>

      <div className={styles.statRow}>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Total Event Aktif</span>
          <span className={styles.statValue}>{activeEvents}</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Event Menunggu Review</span>
          <span className={styles.statValue} style={{ color: '#f59e0b' }}>{pendingEvents}</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Total Event Dibuat</span>
          <span className={styles.statValue} style={{ color: 'var(--text-primary)' }}>{totalEvents}</span>
        </div>
      </div>

      <SellerAnalyticsClient transactions={transactions} />

      <div className={styles.card} style={{ marginTop: '1.5rem' }}>
        <h2 className={styles.title} style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>Aktivitas Terbaru</h2>
        {transactions.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)' }}>Anda belum memiliki transaksi terbaru.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {transactions.slice(0, 5).map(tx => (
              <div key={tx.id} style={{
                padding: '1rem', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center'
              }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', marginBottom: '0.25rem' }}>{tx.eventTitle}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    {new Date(tx.createdAt).toLocaleString('id-ID')}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 700, color: 'var(--success)' }}>+Rp {tx.sellerNetAmount.toLocaleString('id-ID')}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Net Income</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
