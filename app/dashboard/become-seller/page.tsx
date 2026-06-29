import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import styles from "../page.module.css";
import { redirect } from "next/navigation";
import { BecomeSellerForm } from "./BecomeSellerForm";
import Link from "next/link";

export default async function BecomeSellerPage() {
  const session = await verifySession();
  if (!session) redirect("/login");

  const sellerProfile = await prisma.sellerProfile.findUnique({
    where: { userId: session.userId },
  });

  return (
    <div className="animate-fade-in">
      <div className={styles.header}>
        <h1 className={styles.title}>Daftar Menjadi Penyelenggara (Seller)</h1>
        <p className={styles.subtitle}>Buka akses untuk membuat event voting dan event tiket Anda sendiri.</p>
      </div>

      <div className={styles.card}>
        {sellerProfile ? (
          <div>
            {sellerProfile.applicationStatus === "pending" && (
              <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '1.5rem', borderRadius: 'var(--border-radius-md)', borderLeft: '4px solid #f59e0b' }}>
                <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: '#f59e0b', marginBottom: '0.5rem' }}>Pengajuan Sedang Diproses</h3>
                <p style={{ color: 'var(--text-secondary)' }}>
                  Terima kasih! Pengajuan Anda sebagai Penyelenggara Event sedang ditinjau oleh Admin. Proses ini biasanya memakan waktu 1x24 jam kerja.
                </p>
              </div>
            )}
            
            {sellerProfile.applicationStatus === "approved" && (
              <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '1.5rem', borderRadius: 'var(--border-radius-md)', borderLeft: '4px solid var(--success)' }}>
                <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--success)', marginBottom: '0.5rem' }}>Pengajuan Disetujui!</h3>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                  Selamat, akun Anda telah di-upgrade menjadi Seller. Anda sekarang dapat mengakses Seller Dashboard.
                </p>
                <Link href="/seller" style={{ color: 'var(--brand-primary)', fontWeight: 600 }}>
                  Ke Seller Dashboard →
                </Link>
              </div>
            )}
            
            {sellerProfile.applicationStatus === "rejected" && (
              <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '1.5rem', borderRadius: 'var(--border-radius-md)', borderLeft: '4px solid var(--error)' }}>
                <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--error)', marginBottom: '0.5rem' }}>Pengajuan Ditolak</h3>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                  Mohon maaf, pengajuan Anda tidak dapat disetujui saat ini. Alasan:
                </p>
                <p style={{ fontWeight: 500 }}>{sellerProfile.rejectionReason || "Tidak memenuhi syarat."}</p>
                {/* Normally we'd provide a way to resubmit here */}
              </div>
            )}
          </div>
        ) : (
          <BecomeSellerForm />
        )}
      </div>
    </div>
  );
}
