import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import styles from "@/app/dashboard/page.module.css";
import { redirect } from "next/navigation";
import { ExportButton } from "@/components/transactions/ExportButton";
import { AdminTransactionList } from "@/components/transactions/AdminTransactionList";

export default async function AdminTransactionsPage() {
  const session = await verifySession();
  if (!session || (session.role !== "admin" && session.role !== "superadmin")) {
    redirect("/login");
  }

  const transactions = await prisma.transaction.findMany({
    include: {
      event: { 
        select: { 
          title: true, 
          type: true,
          seller: { select: { brandName: true } }
        } 
      },
      user: { select: { fullName: true, email: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 200, // Limit for initial view
  });

  // Serialize the required properties for the client component
  // Explicitly building the object prevents Prisma Decimal or Date objects from causing Next.js serialization errors
  const serializedTransactions = transactions.map(tx => ({
    id: tx.id,
    createdAt: tx.createdAt.toISOString(),
    amount: tx.amount.toString(),
    commissionAmount: tx.commissionAmount.toString(),
    paymentGatewayOrderId: tx.paymentGatewayOrderId,
    paymentStatus: tx.paymentStatus,
    guestEmail: tx.guestEmail,
    event: {
      title: tx.event.title,
      type: tx.event.type,
      seller: { brandName: tx.event.seller.brandName }
    },
    user: tx.user ? {
      fullName: tx.user.fullName,
      email: tx.user.email
    } : null
  }));

  return (
    <div className="animate-fade-in">
      <div className={styles.header} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className={styles.title}>Semua Transaksi</h1>
          <p className={styles.subtitle}>Pantau seluruh transaksi yang terjadi di platform Votara</p>
        </div>
        <ExportButton url="/api/admin/transactions/export" filename="Laporan_Transaksi_Admin.xlsx" />
      </div>

      <div className={styles.card}>
        <AdminTransactionList initialTransactions={serializedTransactions} />
      </div>
    </div>
  );
}
