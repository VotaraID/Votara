import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import styles from "../dashboard/layout.module.css";
import { AdminSidebar } from "./AdminSidebar";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { MobileHeader } from "@/components/MobileHeader";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await verifySession();
  if (!session) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { role: true },
  });

  if (!user || (user.role !== "admin" && user.role !== "superadmin")) {
    redirect("/dashboard");
  }

  return (
    <>
      <MobileHeader />
      <div className={styles.container}>
        <AdminSidebar role={user.role} />
        <div className={styles.content}>
          {children}
        </div>
      </div>
    </>
  );
}
