import styles from "@/app/dashboard/page.module.css";
import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { KycForm } from "./KycForm";
import { CheckCircle, Clock, AlertTriangle } from "lucide-react";

export default async function SellerKycPage() {
  const session = await verifySession();
  if (!session || session.role !== "seller") {
    redirect("/login");
  }

  const sellerProfile = await prisma.sellerProfile.findUnique({
    where: { userId: session.userId },
    include: {
      kycDocuments: {
        orderBy: { submittedAt: 'desc' },
        take: 1
      }
    }
  });

  if (!sellerProfile) redirect("/dashboard");

  const status = sellerProfile.kycStatus;
  const latestDoc = sellerProfile.kycDocuments[0];

  return (
    <div className="animate-fade-in">
      <div className={styles.header}>
        <h1 className={styles.title}>Verifikasi Identitas (KYC)</h1>
        <p className={styles.subtitle}>Wajib diselesaikan sebelum dapat melakukan penarikan dana.</p>
      </div>

      <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '1.5rem', borderRadius: '16px', border: '1px solid var(--border-color)', maxWidth: '600px' }}>
        
        {status === 'approved' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', backgroundColor: 'var(--success-light, #ecfdf5)', color: 'var(--success, #10b981)', borderRadius: '8px', border: '1px solid #a7f3d0' }}>
            <CheckCircle size={24} />
            <div>
              <h3 style={{ fontWeight: 600, fontSize: '1rem', margin: 0 }}>KYC Disetujui</h3>
              <p style={{ margin: 0, fontSize: '0.9rem' }}>Identitas Anda telah terverifikasi. Anda dapat melakukan penarikan dana.</p>
            </div>
          </div>
        )}

        {status === 'pending' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', backgroundColor: '#fffbeb', color: '#f59e0b', borderRadius: '8px', border: '1px solid #fde68a' }}>
            <Clock size={24} />
            <div>
              <h3 style={{ fontWeight: 600, fontSize: '1rem', margin: 0 }}>Menunggu Review</h3>
              <p style={{ margin: 0, fontSize: '0.9rem' }}>Dokumen Anda sedang ditinjau oleh tim Admin Votara. Mohon tunggu 1x24 jam.</p>
            </div>
          </div>
        )}

        {status === 'rejected' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', backgroundColor: 'var(--error-light, #fef2f2)', color: 'var(--error, #ef4444)', borderRadius: '8px', border: '1px solid #fecaca', marginBottom: '1.5rem' }}>
            <AlertTriangle size={24} />
            <div>
              <h3 style={{ fontWeight: 600, fontSize: '1rem', margin: 0 }}>KYC Ditolak</h3>
              <p style={{ margin: 0, fontSize: '0.9rem' }}>Alasan: {latestDoc?.rejectionReason || "Dokumen tidak valid"}</p>
            </div>
          </div>
        )}

        {(status === 'not_submitted' || status === 'rejected') && (
          <>
            <h2 style={{ fontSize: '1.2rem', margin: '1rem 0', color: 'var(--text-primary)' }}>Form Pengajuan KYC</h2>
            <KycForm />
          </>
        )}
      </div>
    </div>
  );
}
