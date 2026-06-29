import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";
import { randomUUID } from "crypto";
import { createSnapTransaction } from "@/lib/midtrans";

export async function POST(request: Request) {
  try {
    const session = await verifySession();
    
    if (session && ["admin", "superadmin", "seller"].includes(session.role)) {
      return NextResponse.json({ error: "Akun dengan role ini tidak diizinkan melakukan pembelian" }, { status: 403 });
    }

    const body = await request.json();
    const { eventId, candidateId, voteCount, email } = body;

    if (!eventId || !candidateId || !voteCount || voteCount < 1) {
      return NextResponse.json({ error: "Data tidak lengkap" }, { status: 400 });
    }

    if (voteCount > 10000) {
      return NextResponse.json({ error: "Maksimal 10.000 vote per transaksi" }, { status: 400 });
    }

    // Fetch event + voting details
    const event = await prisma.event.findUnique({
      where: { id: eventId, type: "voting", status: "published" },
      include: { votingEvent: { include: { categories: { include: { candidates: true } } } } }
    });

    if (!event || !event.votingEvent) {
      return NextResponse.json({ error: "Event tidak ditemukan" }, { status: 404 });
    }

    if (new Date(event.endDate) < new Date()) {
      return NextResponse.json({ error: "Voting telah berakhir" }, { status: 400 });
    }

    let candidate = null;
    let pricePerVote = 0;
    
    for (const category of event.votingEvent.categories) {
      const found = category.candidates.find((c: any) => c.id === candidateId);
      if (found) {
        candidate = found;
        pricePerVote = Number(category.pricePerVote);
        break;
      }
    }

    if (!candidate) {
      return NextResponse.json({ error: "Kandidat tidak ditemukan" }, { status: 404 });
    }

    const totalAmount = pricePerVote * voteCount;
    
    // Commission
    const commissionSetting = await prisma.commissionSetting.findFirst({
      where: { type: "voting" },
      orderBy: { effectiveFrom: "desc" },
    });
    const commissionRate = Number(commissionSetting?.percentage || 5.0);
    const commissionAmount = (totalAmount * commissionRate) / 100;
    const sellerNet = totalAmount - commissionAmount;

    const recipientEmail = email || null;
    const orderId = `VOTE-${randomUUID().slice(0, 8).toUpperCase()}`;

    // Fetch user info if logged in
    let customerName = "Voter";
    let customerEmail = recipientEmail || undefined;
    if (session) {
      const user = await prisma.user.findUnique({
        where: { id: session.userId },
        select: { fullName: true, email: true },
      });
      customerName = user?.fullName || "Voter";
      customerEmail = user?.email || customerEmail;
    }

    // Atomic transaction: create records with status "pending"
    // Note: vote count is NOT incremented here — it's done in the webhook
    const txResult = await prisma.$transaction(async (tx) => {
      const transaction = await tx.transaction.create({
        data: {
          type: "voting",
          userId: session?.userId || null,
          guestEmail: !session ? recipientEmail : null,
          eventId,
          amount: totalAmount,
          commissionRate,
          commissionAmount,
          sellerNetAmount: sellerNet,
          paymentGatewayOrderId: orderId,
          paymentStatus: "pending",
          expiredAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      });

      await tx.votingTransactionDetail.create({
        data: {
          transactionId: transaction.id,
          candidateId,
          voteCount,
        },
      });

      // Record audit log if user is logged in
      if (session?.userId) {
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
      }

      return transaction;
    });

    // Create Midtrans Snap transaction
    let snapToken: string;
    try {
      const result = await createSnapTransaction({
        orderId,
        grossAmount: totalAmount,
        customerName,
        customerEmail,
        itemDetails: [
          {
            id: candidateId,
            name: `Vote ${candidate.name} - ${event.title}`,
            price: pricePerVote,
            quantity: voteCount,
          },
        ],
      });
      snapToken = result.token;
    } catch (midtransErr: any) {
      console.error("Midtrans Snap error:", midtransErr?.message || midtransErr);
      console.error("Midtrans response:", JSON.stringify(midtransErr?.ApiResponse || midtransErr?.httpStatusCode || "unknown"));
      return NextResponse.json({ error: "Gagal menghubungi payment gateway. Coba lagi." }, { status: 502 });
    }

    return NextResponse.json({ 
      snapToken,
      orderId,
      message: "Silakan selesaikan pembayaran",
    }, { status: 201 });
  } catch (error: any) {
    console.error("Voting transaction error:", error?.message || error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
