import { prisma } from "@/lib/prisma";
import styles from "@/app/dashboard/page.module.css";
import { verifySession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { CreateOrganizerForm } from "./CreateOrganizerForm";
import { Users } from "lucide-react";

export default async function SellerOrganizersPage() {
  const session = await verifySession();
  if (!session || session.role !== "seller") {
    redirect("/login");
  }

  const sellerProfile = await prisma.sellerProfile.findUnique({
    where: { userId: session.userId }
  });

  if (!sellerProfile) redirect("/dashboard");

  const organizers = await prisma.organizerProfile.findMany({
    where: { sellerId: sellerProfile.id },
    include: {
      user: true,
      _count: { select: { assignments: true, ticketsScanned: true } }
    },
    orderBy: { createdAt: 'desc' }
  });

  return (
    <div className="animate-fade-in">
      <div className={styles.header}>
        <h1 className={styles.title}>Manajemen Organizer</h1>
        <p className={styles.subtitle}>Buat dan kelola akun organizer untuk memindai tiket di lapangan.</p>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2rem' }}>
        {/* Left Column: Create Form */}
        <div style={{ flex: '1 1 300px', backgroundColor: 'var(--bg-secondary)', padding: '1.5rem', borderRadius: '16px', border: '1px solid var(--border-color)', height: 'fit-content' }}>
          <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem', color: 'var(--text-primary)' }}>Buat Akun Organizer</h2>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
            Akun ini akan digunakan oleh panitia/staff Anda untuk login dan melakukan scan tiket QR.
          </p>
          <CreateOrganizerForm />
        </div>

        {/* Right Column: List of Organizers */}
        <div style={{ flex: '2 1 400px', backgroundColor: 'var(--bg-secondary)', padding: '1.5rem', borderRadius: '16px', border: '1px solid var(--border-color)' }}>
          <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Users size={20} /> Daftar Organizer
          </h2>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {organizers.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', backgroundColor: 'var(--bg-primary)', borderRadius: '8px', border: '1px dashed var(--border-color)' }}>
                <p style={{ color: 'var(--text-secondary)' }}>Belum ada akun organizer. Buat akun pertama Anda di sebelah kiri.</p>
              </div>
            ) : (
              organizers.map((org) => (
                <div key={org.id} style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'space-between', alignItems: 'center', padding: '1.25rem', backgroundColor: 'var(--bg-primary)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <div style={{ flex: '1 1 200px' }}>
                    <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 0.25rem 0' }}>{org.user.fullName}</h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>{org.user.email}</p>
                  </div>
                  <div style={{ flex: '1 1 150px', textAlign: 'right', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    <p style={{ margin: '0 0 0.25rem 0' }}>Status: <span style={{ color: org.isActive ? 'var(--success)' : 'var(--error)', fontWeight: 600 }}>{org.isActive ? 'Aktif' : 'Non-aktif'}</span></p>
                    <p style={{ margin: '0 0 0.25rem 0' }}>Event Ditugaskan: <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{org._count.assignments}</span></p>
                    <p style={{ margin: 0 }}>Tiket Discan: <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{org._count.ticketsScanned}</span></p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
