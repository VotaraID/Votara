import { prisma } from "@/lib/prisma";
import styles from "@/app/dashboard/page.module.css";
import { AdminWithdrawalActions } from "./AdminWithdrawalActions";

export default async function AdminWithdrawalsPage() {
  const pendingWithdrawals = await prisma.withdrawalRequest.findMany({
    where: { status: "pending" },
    include: {
      wallet: {
        include: { user: true }
      }
    },
    orderBy: { createdAt: 'asc' }
  });

  return (
    <div className="animate-fade-in">
      <div className={styles.header}>
        <h1 className={styles.title}>Pencairan Dana (Withdrawal)</h1>
        <p className={styles.subtitle}>Proses pengajuan penarikan saldo oleh seller/user.</p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {pendingWithdrawals.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', backgroundColor: 'var(--bg-secondary)', borderRadius: '16px', border: '1px solid var(--border-color)' }}>
            <p style={{ color: 'var(--text-secondary)' }}>Tidak ada pengajuan pencairan dana yang pending.</p>
          </div>
        ) : (
          pendingWithdrawals.map((req) => (
            <div key={req.id} style={{ padding: '1.5rem', backgroundColor: 'var(--bg-secondary)', borderRadius: '16px', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
                <div style={{ minWidth: '200px' }}>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 600, margin: '0 0 0.25rem 0' }}>{req.wallet.user.fullName}</h3>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: 0 }}>Email: {req.wallet.user.email}</p>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: 0, marginTop: '0.5rem' }}>Bank: {req.bankName}</p>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: 0 }}>No. Rekening: {req.bankAccountNumber}</p>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: 0 }}>Atas Nama: {req.accountHolderName}</p>
                </div>
                <div style={{ textAlign: 'left', minWidth: '150px' }}>
                  <span style={{ display: 'inline-block', padding: '0.25rem 0.75rem', backgroundColor: '#fef3c7', color: '#d97706', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 600 }}>
                    PENDING
                  </span>
                  <div style={{ marginTop: '0.75rem' }}>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>Jumlah Penarikan:</p>
                    <p style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                      Rp {Number(req.amount).toLocaleString("id-ID")}
                    </p>
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                    Diajukan: {new Date(req.createdAt).toLocaleString('id-ID')}
                  </p>
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem', marginTop: '0.5rem' }}>
                <AdminWithdrawalActions withdrawalId={req.id} />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
