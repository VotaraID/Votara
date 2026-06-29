import { prisma } from "@/lib/prisma";
import styles from "@/app/dashboard/page.module.css";
import { AdminKycActions } from "./AdminKycActions";

export default async function AdminKycPage() {
  const pendingKycs = await prisma.kycDocument.findMany({
    where: { status: "pending" },
    include: {
      seller: {
        include: { user: true }
      }
    },
    orderBy: { submittedAt: 'asc' }
  });

  return (
    <div className="animate-fade-in">
      <div className={styles.header}>
        <h1 className={styles.title}>Review KYC Seller</h1>
        <p className={styles.subtitle}>Tinjau dokumen identitas pengajuan seller.</p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {pendingKycs.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', backgroundColor: 'var(--bg-secondary)', borderRadius: '16px', border: '1px solid var(--border-color)' }}>
            <p style={{ color: 'var(--text-secondary)' }}>Tidak ada pengajuan KYC yang pending.</p>
          </div>
        ) : (
          pendingKycs.map((kyc) => (
            <div key={kyc.id} style={{ padding: '1.5rem', backgroundColor: 'var(--bg-secondary)', borderRadius: '16px', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
                <div style={{ minWidth: '200px' }}>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 600, margin: '0 0 0.25rem 0' }}>{kyc.fullName}</h3>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: 0 }}>Brand: {kyc.seller.brandName}</p>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: 0 }}>NIK: {kyc.nik}</p>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: 0 }}>TTL: {new Date(kyc.birthDate).toLocaleDateString('id-ID')}</p>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: 0 }}>Alamat: {kyc.address}</p>
                </div>
                <div style={{ textAlign: 'left', minWidth: '150px' }}>
                  <span style={{ display: 'inline-block', padding: '0.25rem 0.75rem', backgroundColor: '#fef3c7', color: '#d97706', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 600 }}>
                    PENDING
                  </span>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                    Diajukan: {new Date(kyc.submittedAt).toLocaleDateString('id-ID')}
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginTop: '1rem' }}>
                <div style={{ flex: '1 1 300px' }}>
                  <p style={{ fontSize: '0.9rem', fontWeight: 600, margin: '0 0 0.5rem 0' }}>Foto KTP</p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={kyc.ktpPhotoPath} alt="KTP" style={{ width: '100%', borderRadius: '8px', border: '1px solid var(--border-color)', objectFit: 'cover', aspectRatio: '16/9' }} />
                </div>
                <div style={{ flex: '1 1 300px' }}>
                  <p style={{ fontSize: '0.9rem', fontWeight: 600, margin: '0 0 0.5rem 0' }}>Foto Selfie</p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={kyc.selfiePhotoPath} alt="Selfie" style={{ width: '100%', borderRadius: '8px', border: '1px solid var(--border-color)', objectFit: 'cover', aspectRatio: '3/4' }} />
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem', marginTop: '0.5rem' }}>
                <AdminKycActions kycId={kyc.id} />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
