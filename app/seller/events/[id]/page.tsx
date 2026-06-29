import { prisma } from "@/lib/prisma";
import styles from "@/app/dashboard/page.module.css";
import { verifySession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { ArrowLeft, Users } from "lucide-react";
import Link from "next/link";
import { AssignOrganizerForm } from "./AssignOrganizerForm";

export default async function SellerEventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await verifySession();
  if (!session || session.role !== "seller") {
    redirect("/login");
  }

  const { id } = await params;
  const seller = await prisma.sellerProfile.findUnique({
    where: { userId: session.userId }
  });

  if (!seller) redirect("/dashboard");

  const event = await prisma.event.findUnique({
    where: { id, sellerId: seller.id },
    include: {
      organizers: {
        include: {
          organizer: { include: { user: true } }
        }
      }
    }
  });

  if (!event) redirect("/seller/events");

  // Get all active organizers for this seller not yet assigned to this event
  const assignedOrganizerIds = event.organizers.map(o => o.organizerId);
  const availableOrganizers = await prisma.organizerProfile.findMany({
    where: {
      sellerId: seller.id,
      isActive: true,
      id: { notIn: assignedOrganizerIds }
    },
    include: { user: true }
  });

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: '1rem' }}>
        <Link href="/seller/events" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)' }}>
          <ArrowLeft size={18} /> Kembali ke Daftar Event
        </Link>
      </div>

      <div className={styles.header}>
        <h1 className={styles.title}>{event.title}</h1>
        <p className={styles.subtitle}>Detail Event & Manajemen Penugasan Organizer</p>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2rem' }}>
        {/* Left Column: Event Summary */}
        <div style={{ flex: '1 1 300px', backgroundColor: 'var(--bg-secondary)', padding: '1.5rem', borderRadius: '16px', border: '1px solid var(--border-color)', height: 'fit-content' }}>
          <h2 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--text-primary)' }}>Ringkasan Event</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', fontSize: '0.9rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Tipe:</span>
              <span style={{ fontWeight: 600, textTransform: 'uppercase', textAlign: 'right' }}>{event.type}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Status:</span>
              <span style={{ fontWeight: 600, textTransform: 'uppercase', textAlign: 'right', color: event.status === 'published' ? 'var(--success)' : 'var(--warning)' }}>{event.status}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Mulai:</span>
              <span style={{ fontWeight: 600, textAlign: 'right' }}>{new Date(event.startDate).toLocaleDateString('id-ID')}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Selesai:</span>
              <span style={{ fontWeight: 600, textAlign: 'right' }}>{new Date(event.endDate).toLocaleDateString('id-ID')}</span>
            </div>
          </div>
        </div>

        {/* Right Column: Organizers */}
        <div style={{ flex: '2 1 400px', backgroundColor: 'var(--bg-secondary)', padding: '1.5rem', borderRadius: '16px', border: '1px solid var(--border-color)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Users size={20} /> Organizer yang Ditugaskan
            </h2>
          </div>

          <AssignOrganizerForm eventId={event.id} availableOrganizers={availableOrganizers} />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.5rem' }}>
            {event.organizers.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', backgroundColor: 'var(--bg-primary)', borderRadius: '8px', border: '1px dashed var(--border-color)' }}>
                <p style={{ color: 'var(--text-secondary)' }}>Belum ada organizer yang ditugaskan untuk event ini.</p>
              </div>
            ) : (
              event.organizers.map((assignment) => (
                <div key={assignment.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', backgroundColor: 'var(--bg-primary)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <div>
                    <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 0.25rem 0' }}>{assignment.organizer.user.fullName}</h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>{assignment.organizer.user.email}</p>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    Ditugaskan pada: {new Date(assignment.assignedAt).toLocaleDateString('id-ID')}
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
