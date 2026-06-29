import styles from "./layout.module.css";
import { DashboardSidebar } from "./DashboardSidebar";
import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { MobileHeader } from "@/components/MobileHeader";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await verifySession();
  let role = "buyer";
  if (session) {
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { role: true },
    });
    if (user) role = user.role;
  }

  return (
    <>
      <MobileHeader />
      <div className={styles.container}>
        <DashboardSidebar role={role} />
        <div className={styles.content}>
          {children}
        </div>
      </div>
    </>
  );
}
