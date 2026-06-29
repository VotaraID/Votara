import styles from "@/app/dashboard/page.module.css";
import { AdminSettingsForm } from "./AdminSettingsForm";
import { verifySession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

export default async function AdminSettingsPage() {
  const session = await verifySession();
  if (!session || session.role !== "superadmin") {
    redirect("/admin/overview");
  }

  // Fetch the latest commission settings
  const [votingSettings, ticketSettings] = await Promise.all([
    prisma.commissionSetting.findFirst({
      where: { type: "voting" },
      orderBy: { effectiveFrom: "desc" },
    }),
    prisma.commissionSetting.findFirst({
      where: { type: "ticket" },
      orderBy: { effectiveFrom: "desc" },
    })
  ]);

  const initialData = {
    voting: Number(votingSettings?.percentage || 5.0),
    ticket: Number(ticketSettings?.percentage || 5.0),
  };

  return (
    <div className="animate-fade-in">
      <div className={styles.header}>
        <h1 className={styles.title}>Pengaturan Global (Superadmin)</h1>
        <p className={styles.subtitle}>Konfigurasi sistem Votara secara menyeluruh</p>
      </div>

      <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '1.5rem', borderRadius: '16px', border: '1px solid var(--border-color)', maxWidth: '600px' }}>
        <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem', color: 'var(--text-primary)' }}>Persentase Komisi</h2>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
          Tentukan potongan komisi *flat* yang dikenakan ke seller untuk setiap transaksi. Nilai ini akan berlaku untuk transaksi baru setelah pengaturan disimpan.
        </p>
        
        <AdminSettingsForm initialData={initialData} />
      </div>
    </div>
  );
}
