import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import { PrintableReceipt } from "@/components/transactions/PrintableReceipt";

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await verifySession();
  if (!session) redirect("/login");

  const resolvedParams = await params;
  const transactionId = resolvedParams.id;

  const transaction = await prisma.transaction.findUnique({
    where: { 
      id: transactionId,
      userId: session.userId // Ensure they only see their own receipt
    },
    include: {
      event: true,
      votingDetails: { include: { candidate: true } },
      ticketDetails: { include: { ticketCategory: true } },
    }
  });

  if (!transaction || transaction.paymentStatus !== "paid") {
    notFound();
  }

  // Next.js URL helper to get the current host for the validation URL
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const validationUrl = `${baseUrl}/verify/receipt/${transaction.id}`;

  // Serialize Prisma objects (which contain Decimal) to plain objects
  const serializedTransaction = JSON.parse(JSON.stringify(transaction));

  return <PrintableReceipt transaction={serializedTransaction} validationUrl={validationUrl} />;
}
