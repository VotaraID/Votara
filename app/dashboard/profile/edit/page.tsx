import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import styles from "../../page.module.css";
import { redirect } from "next/navigation";
import ProfileEditForm from "../ProfileEditForm";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default async function ProfileEditPage() {
  const session = await verifySession();
  if (!session) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
  });

  if (!user) redirect("/login");

  return (
    <div className="animate-fade-in">
      <div className={styles.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
          <Link href="/dashboard/profile" style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center' }}>
            <ArrowLeft size={24} />
          </Link>
          <h1 className={styles.title} style={{ margin: 0 }}>Edit Profil</h1>
        </div>
        <p className={styles.subtitle}>Perbarui informasi pribadi akun Anda</p>
      </div>

      <div className={styles.card} style={{ maxWidth: '600px', margin: '0 auto', padding: '2rem' }}>
        <ProfileEditForm user={{
          fullName: user.fullName,
          email: user.email,
          phone: user.phone
        }} />
      </div>
    </div>
  );
}
