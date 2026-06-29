import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import styles from "../page.module.css";
import { redirect } from "next/navigation";
import { WalletClientForm } from "./WalletClientForm";

export default async function WalletPage() {
  const session = await verifySession();
  if (!session) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: {
      wallet: {
        include: {
          withdrawals: {
            orderBy: { createdAt: 'desc' },
            take: 10
          }
        }
      },
      sellerProfile: true,
    }
  });

  if (!user || !user.wallet) redirect("/dashboard");

  const pendingWithdrawals = user.wallet.withdrawals.filter(w => w.status === "pending");
  const pendingAmount = pendingWithdrawals.reduce((sum, w) => sum + Number(w.amount), 0);
  const activeBalance = Number(user.wallet.balance);
  const totalBalance = activeBalance + pendingAmount;

  return (
    <div className="animate-fade-in">
      <div className={styles.header}>
        <h1 className={styles.title}>In-App Wallet</h1>
        <p className={styles.subtitle}>Kelola saldo penghasilan dan penarikan dana Anda</p>
      </div>

      <div className={styles.statRow} style={{ marginBottom: '2rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
        <div className={styles.statCard} style={{ backgroundColor: 'var(--brand-primary)', color: 'white' }}>
          <span className={styles.statLabel} style={{ color: 'rgba(255,255,255,0.8)' }}>Total Saldo (Termasuk Diproses)</span>
          <span className={styles.statValue} style={{ color: 'white', fontSize: '2rem' }}>
            Rp {totalBalance.toLocaleString("id-ID")}
          </span>
        </div>
        <div className={styles.statCard} style={{ border: '1px solid var(--border-color)' }}>
          <span className={styles.statLabel}>Saldo Tersedia (Bisa Ditarik)</span>
          <span className={styles.statValue} style={{ color: 'var(--success)', fontSize: '1.5rem' }}>
            Rp {activeBalance.toLocaleString("id-ID")}
          </span>
        </div>
        <div className={styles.statCard} style={{ border: '1px solid var(--border-color)' }}>
          <span className={styles.statLabel}>Sedang Diproses (Pending)</span>
          <span className={styles.statValue} style={{ color: 'var(--warning)', fontSize: '1.5rem' }}>
            Rp {pendingAmount.toLocaleString("id-ID")}
          </span>
        </div>
      </div>

      <div className={styles.card}>
        <h2 className={styles.title} style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>Penarikan Dana (Withdrawal)</h2>
        <div style={{ maxWidth: '600px' }}>
          <WalletClientForm 
            maxBalance={Number(user.wallet.balance)}
            role={user.role}
            kycStatus={user.sellerProfile?.kycStatus || null}
            bankName={user.sellerProfile?.bankName || null}
            bankAccountNumber={user.sellerProfile?.bankAccountNumber || null}
          />
        </div>
      </div>

      {user.wallet.withdrawals.length > 0 && (
        <div className={styles.card} style={{ marginTop: '2rem' }}>
          <h2 className={styles.title} style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>Riwayat Penarikan</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {user.wallet.withdrawals.map((w: any) => (
              <div key={w.id} style={{ padding: '1rem', border: '1px solid var(--border-color)', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <p style={{ fontWeight: 600, fontSize: '1rem', margin: '0 0 0.25rem 0' }}>Rp {Number(w.amount).toLocaleString('id-ID')}</p>
                      <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: 0 }}>
                        {w.bankName} - {w.bankAccountNumber}
                      </p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0 0' }}>
                        {new Date(w.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    <div>
                      <span style={{
                        padding: '0.25rem 0.75rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', display: 'inline-block',
                        backgroundColor: w.status === 'processed' ? 'rgba(16,185,129,0.1)' : w.status === 'pending' ? 'rgba(245,158,11,0.1)' : 'rgba(239,68,68,0.1)',
                        color: w.status === 'processed' ? 'var(--success)' : w.status === 'pending' ? 'var(--warning)' : 'var(--error)'
                      }}>
                        {w.status === 'processed' ? 'Berhasil' : w.status === 'pending' ? 'Diproses' : 'Ditolak'}
                      </span>
                    </div>
                  </div>
                  
                  {/* Tampilkan alasan penolakan atau bukti transfer di baris baru */}
                  {w.status === 'rejected' && w.rejectionReason && (
                    <div style={{ marginTop: '0.75rem', padding: '0.75rem', backgroundColor: 'rgba(239,68,68,0.05)', borderLeft: '3px solid var(--error)', borderRadius: '4px' }}>
                      <p style={{ fontSize: '0.8rem', color: 'var(--error)', margin: 0 }}>
                        <span style={{ fontWeight: 600 }}>Alasan ditolak:</span> {w.rejectionReason}
                      </p>
                    </div>
                  )}

                  {w.status === 'processed' && w.transferProofUrl && (
                    <div style={{ marginTop: '0.75rem' }}>
                      <a 
                        href={w.transferProofUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        style={{ display: 'inline-flex', alignItems: 'center', fontSize: '0.8rem', color: 'var(--brand-primary)', textDecoration: 'none', fontWeight: 500 }}
                      >
                        Lihat Bukti Transfer &rarr;
                      </a>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
