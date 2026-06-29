import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  // Authorization check — CRON_SECRET must be set and match
  const authHeader = request.headers.get('authorization');
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const now = new Date();

    // 1. Cari semua transaksi berstatus 'pending' yang sudah expired
    const expiredTransactions = await prisma.transaction.findMany({
      where: {
        paymentStatus: "pending",
        expiredAt: {
          lt: now
        }
      },
      include: {
        ticketDetails: true
      }
    });

    if (expiredTransactions.length === 0) {
      return NextResponse.json({ status: "ok", message: "No expired transactions found." });
    }

    console.log(`[Cron] Found ${expiredTransactions.length} expired transactions.`);

    let processed = 0;

    // 2. Batalkan setiap transaksi dan kembalikan kuota tiket
    for (const trx of expiredTransactions) {
      await prisma.$transaction(async (tx) => {
        // Update status transaksi menjadi cancelled
        await tx.transaction.update({
          where: { id: trx.id },
          data: { paymentStatus: "expired" }
        });

        // Kembalikan kuota tiket jika ada
        for (const detail of trx.ticketDetails) {
          await tx.ticketCategory.update({
            where: { id: detail.ticketCategoryId },
            data: { soldCount: { decrement: detail.quantity } }
          });
        }
      });
      processed++;
    }

    return NextResponse.json({ status: "ok", processed });
  } catch (error: any) {
    console.error("[Cron] Error processing expired transactions:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
