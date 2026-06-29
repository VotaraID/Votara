import { prisma } from "@/lib/prisma";
import styles from "../../dashboard/page.module.css";
import { AdminSellerActions } from "./AdminSellerActions";

export default async function AdminSellersPage() {
  const pendingSellers = await prisma.sellerProfile.findMany({
    where: { applicationStatus: "pending" },
    include: { user: true },
    orderBy: { createdAt: "desc" }
  });

  return (
    <div className="animate-fade-in">
      <div className={styles.header}>
        <h1 className={styles.title}>Persetujuan Penyelenggara (Seller)</h1>
        <p className={styles.subtitle}>Daftar pengajuan akun seller yang menunggu persetujuan Anda</p>
      </div>

      <div className={styles.card}>
        {pendingSellers.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)' }}>Tidak ada pengajuan seller baru saat ini.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {pendingSellers.map(seller => (
              <div key={seller.id} style={{ padding: '1rem', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <h3 style={{ fontWeight: 600, fontSize: '1.125rem' }}>{seller.brandName}</h3>
                    <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                      Pemohon: {seller.user.fullName} ({seller.user.email})
                    </p>
                    <p style={{ fontSize: '0.875rem' }}>Bank: {seller.bankName} - {seller.bankAccountNumber}</p>
                    <p style={{ fontSize: '0.875rem', marginTop: '0.5rem', color: 'var(--text-secondary)' }}>
                      {seller.description}
                    </p>
                  </div>
                  <AdminSellerActions sellerId={seller.id} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
