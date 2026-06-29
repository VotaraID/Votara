import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";
import { sendWithdrawalSuccessEmail } from "@/lib/email";

export async function POST(request: Request) {
  try {
    const session = await verifySession();
    if (!session || (session.role !== "admin" && session.role !== "superadmin")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { withdrawalId, action, rejectionReason, transferProofUrl } = body;

    if (!withdrawalId || !action || !["approve", "reject"].includes(action)) {
      return NextResponse.json({ error: "Data tidak valid" }, { status: 400 });
    }

    if (action === "approve" && !transferProofUrl) {
      return NextResponse.json({ error: "Bukti transfer wajib disertakan" }, { status: 400 });
    }

    const withdrawal = await prisma.withdrawalRequest.findUnique({
      where: { id: withdrawalId },
      include: { wallet: { include: { user: true } } }
    });

    if (!withdrawal) {
      return NextResponse.json({ error: "Permintaan penarikan tidak ditemukan" }, { status: 404 });
    }

    if (withdrawal.status !== "pending") {
      return NextResponse.json({ error: "Status penarikan sudah diproses sebelumnya" }, { status: 400 });
    }

    const newStatus = action === "approve" ? "processed" : "rejected";
    const amountNum = Number(withdrawal.amount);

    await prisma.$transaction(async (tx) => {
      // 1. Update withdrawal request status
      await tx.withdrawalRequest.update({
        where: { id: withdrawalId },
        data: {
          status: newStatus,
          rejectionReason: action === "reject" ? rejectionReason : null,
          transferProofUrl: action === "approve" ? transferProofUrl : null,
          reviewedById: session.userId,
          reviewedAt: new Date(),
          processedAt: action === "approve" ? new Date() : null,
        }
      });

      // 2. Notifications & Wallet Updates
      if (action === "reject") {
        const updatedWallet = await tx.wallet.update({
          where: { id: withdrawal.walletId },
          data: { balance: { increment: withdrawal.amount } }
        });

        await tx.walletTransaction.create({
          data: {
            walletId: withdrawal.walletId,
            type: "credit",
            amount: withdrawal.amount,
            sourceType: "refund",
            referenceId: withdrawal.id,
            notes: `Pengembalian dana penarikan yang ditolak: ${rejectionReason}`,
            balanceAfter: updatedWallet.balance,
          }
        });

        await tx.notification.create({
          data: {
            userId: withdrawal.wallet.userId,
            title: "Penarikan Dana Ditolak",
            message: `Pengajuan penarikan dana Anda sebesar Rp ${amountNum.toLocaleString("id-ID")} ditolak. Alasan: ${rejectionReason}. Saldo telah dikembalikan.`,
            linkUrl: "/dashboard/wallet",
            isRead: false
          }
        });

      } else if (action === "approve") {
        await tx.notification.create({
          data: {
            userId: withdrawal.wallet.userId,
            title: "Penarikan Dana Berhasil",
            message: `Dana sebesar Rp ${amountNum.toLocaleString("id-ID")} berhasil ditransfer ke rekening Anda.`,
            linkUrl: "/dashboard/wallet",
            isRead: false
          }
        });
      }
    });

    // 3. Send Email Outside Transaction
    if (action === "approve") {
      await sendWithdrawalSuccessEmail(
        withdrawal.wallet.user.email,
        amountNum,
        withdrawal.bankName,
        withdrawal.accountHolderName,
        transferProofUrl
      );
    }

    return NextResponse.json({ message: `Penarikan berhasil di-${action}` }, { status: 200 });

  } catch (error) {
    console.error("Withdrawal review error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
