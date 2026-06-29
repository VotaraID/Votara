import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";
import { randomUUID } from "crypto";
import { createSnapTransaction } from "@/lib/midtrans";

export async function POST(request: Request) {
  try {
    const session = await verifySession();
    if (!session) {
      return NextResponse.json({ error: "Anda harus login untuk membeli tiket" }, { status: 401 });
    }

    if (["admin", "superadmin", "seller"].includes(session.role)) {
      return NextResponse.json({ error: "Akun dengan role ini tidak diizinkan melakukan pembelian" }, { status: 403 });
    }

    const body = await request.json();
    const { eventId, categoryId, quantity, email } = body;

    if (!eventId || !categoryId || !quantity || quantity < 1 || quantity > 10) {
      return NextResponse.json({ error: "Data tidak lengkap atau jumlah tidak valid (maks 10)" }, { status: 400 });
    }

    // Fetch event + ticket details
    const event = await prisma.event.findUnique({
      where: { id: eventId, type: "ticket", status: "published" },
      include: { ticketEvent: { include: { categories: true } } }
    });

    if (!event || !event.ticketEvent) {
      return NextResponse.json({ error: "Event tidak ditemukan" }, { status: 404 });
    }

    if (new Date(event.endDate) < new Date()) {
      return NextResponse.json({ error: "Penjualan tiket telah berakhir" }, { status: 400 });
    }

    const category = event.ticketEvent.categories.find(c => c.id === categoryId);
    if (!category) {
      return NextResponse.json({ error: "Kategori tiket tidak ditemukan" }, { status: 404 });
    }

    const remaining = category.totalQuota - category.soldCount;
    if (remaining < quantity) {
      return NextResponse.json({ error: `Stok tidak cukup. Sisa: ${remaining} tiket` }, { status: 400 });
    }

    const unitPrice = Number(category.price);
    const totalAmount = unitPrice * quantity;

    // Commission
    const commissionSetting = await prisma.commissionSetting.findFirst({
      where: { type: "ticket" },
      orderBy: { effectiveFrom: "desc" },
    });
    const commissionRate = Number(commissionSetting?.percentage || 5.0);
    const commissionAmount = (totalAmount * commissionRate) / 100;
    const sellerNet = totalAmount - commissionAmount;

    const recipientEmail = email || null;
    const orderId = `TIX-${randomUUID().slice(0, 8).toUpperCase()}`;

    // Fetch user info for Midtrans
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { fullName: true, email: true },
    });

    // Atomic transaction: stock check + record creation (prevents overselling)
    const txResult = await prisma.$transaction(async (tx) => {
      // Re-fetch category INSIDE transaction to get latest soldCount
      const freshCategory = await tx.ticketCategory.findUnique({
        where: { id: categoryId },
      });

      if (!freshCategory) {
        throw new Error("TICKET_CATEGORY_NOT_FOUND");
      }

      const remaining = freshCategory.totalQuota - freshCategory.soldCount;
      if (remaining < quantity) {
        throw new Error(`INSUFFICIENT_STOCK:${remaining}`);
      }

      // 1. Create transaction (PENDING)
      const transaction = await tx.transaction.create({
        data: {
          type: "ticket",
          userId: session.userId,
          eventId,
          amount: totalAmount,
          commissionRate,
          commissionAmount,
          sellerNetAmount: sellerNet,
          paymentGatewayOrderId: orderId,
          paymentStatus: "pending",
          expiredAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 jam
        },
      });

      // 2. Create ticket transaction detail
      const detail = await tx.ticketTransactionDetail.create({
        data: {
          transactionId: transaction.id,
          ticketCategoryId: categoryId,
          quantity,
          unitPrice,
        },
      });

      // 3. Create individual ticket records (status "pending")
      const ticketData = Array.from({ length: quantity }, () => ({
        detailId: detail.id,
        qrCodeHash: `QR-${randomUUID()}`,
        emailSentTo: recipientEmail,
        status: "pending",
      }));
      await tx.ticket.createMany({ data: ticketData });

      // 4. Reserve stock (increment sold count)
      await tx.ticketCategory.update({
        where: { id: categoryId },
        data: { soldCount: { increment: quantity } },
      });

      // 5. Record audit log
      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: 'CREATE_TRANSACTION',
          entityType: 'Transaction',
          entityId: transaction.id,
          ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
          userAgent: request.headers.get('user-agent') || 'unknown',
        }
      });

      return transaction;
    });

    // Create Midtrans Snap transaction
    const { token: snapToken } = await createSnapTransaction({
      orderId,
      grossAmount: totalAmount,
      customerName: user?.fullName || "Buyer",
      customerEmail: user?.email || recipientEmail || undefined,
      itemDetails: [
        {
          id: categoryId,
          name: `${event.title} - ${category.name}`,
          price: unitPrice,
          quantity,
        },
      ],
    });

    return NextResponse.json({ 
      snapToken,
      orderId,
      message: "Silakan selesaikan pembayaran",
    }, { status: 201 });
  } catch (error: any) {
    // Handle custom transaction errors
    if (error?.message?.startsWith("INSUFFICIENT_STOCK:")) {
      const remaining = error.message.split(":")[1];
      return NextResponse.json({ error: `Stok tidak cukup. Sisa: ${remaining} tiket` }, { status: 400 });
    }
    if (error?.message === "TICKET_CATEGORY_NOT_FOUND") {
      return NextResponse.json({ error: "Kategori tiket tidak ditemukan" }, { status: 404 });
    }
    console.error("Ticket transaction error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
