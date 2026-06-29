import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const session = await verifySession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { amount, bankName, bankAccountNumber, accountHolderName } = body;

    if (!amount || amount < 50000 || !bankName || !bankAccountNumber || !accountHolderName) {
      return NextResponse.json({ error: "Data tidak lengkap atau jumlah minimal Rp 50.000" }, { status: 400 });
    }

    // Check user and wallet
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      include: {
        wallet: true,
        sellerProfile: true,
      }
    });

    if (!user || !user.wallet) {
      return NextResponse.json({ error: "Wallet tidak ditemukan" }, { status: 404 });
    }

    if (user.role === "seller" && user.sellerProfile?.kycStatus !== "approved") {
      return NextResponse.json({ error: "Selesaikan verifikasi KYC terlebih dahulu" }, { status: 403 });
    }

    if (Number(user.wallet.balance) < amount) {
      return NextResponse.json({ error: "Saldo tidak mencukupi" }, { status: 400 });
    }

    // Process transaction atomically
    await prisma.$transaction(async (tx) => {
      // 1. Create withdrawal request
      const withdrawal = await tx.withdrawalRequest.create({
        data: {
          walletId: user.wallet!.id,
          amount,
          bankName,
          bankAccountNumber,
          accountHolderName,
          status: "pending",
        }
      });

      // 2. Deduct from wallet balance
      const updatedWallet = await tx.wallet.update({
        where: { id: user.wallet!.id },
        data: {
          balance: { decrement: amount }
        }
      });

      // 3. Create wallet transaction record (debit)
      await tx.walletTransaction.create({
        data: {
          walletId: user.wallet!.id,
          type: "debit",
          amount,
          sourceType: "withdrawal",
          referenceId: withdrawal.id,
          notes: `Penarikan dana ke ${bankName} - ${bankAccountNumber}`,
          balanceAfter: updatedWallet.balance,
        }
      });

      // 4. Update seller profile bank info if it's a seller and they don't have it saved yet
      if (user.role === "seller" && user.sellerProfile) {
        await tx.sellerProfile.update({
          where: { id: user.sellerProfile.id },
          data: {
            bankName: user.sellerProfile.bankName || bankName,
            bankAccountNumber: user.sellerProfile.bankAccountNumber || bankAccountNumber,
          }
        });
      }

      // 5. Create notifications for admins
      const admins = await tx.user.findMany({ 
        where: { role: { in: ['admin', 'superadmin'] } } 
      });
      
      if (admins.length > 0) {
        await tx.notification.createMany({
          data: admins.map(admin => ({
            userId: admin.id,
            title: "Permintaan Penarikan Baru",
            message: `Pengguna ${user.fullName} mengajukan penarikan dana sebesar Rp ${amount.toLocaleString("id-ID")}`,
            linkUrl: "/admin/withdrawals",
            isRead: false
          }))
        });
      }
    });

    return NextResponse.json({ message: "Pengajuan penarikan dana berhasil" }, { status: 201 });

  } catch (error) {
    console.error("Withdrawal error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
