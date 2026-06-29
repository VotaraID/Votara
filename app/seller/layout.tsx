import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import styles from "../dashboard/layout.module.css";
import { SellerSidebar } from "./SellerSidebar";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { MobileHeader } from "@/components/MobileHeader";

export default async function SellerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await verifySession();
  if (!session) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: { sellerProfile: true }
  });

  if (!user || user.role !== "seller") {
    redirect("/dashboard");
  }

  if (user.sellerProfile?.applicationStatus !== "approved") {
    redirect("/dashboard/become-seller");
  }

  return (
    <>
      <MobileHeader />
      <div className={styles.container}>
        <SellerSidebar />
        <div className={styles.content}>
          {children}
        </div>
      </div>
    </>
  );
}
