import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const session = await verifySession();
    if (!session || (session.role !== "admin" && session.role !== "superadmin")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { sellerId, action } = await request.json();

    if (!sellerId || !action) {
      return NextResponse.json({ error: "Bad Request" }, { status: 400 });
    }

    const validActions = ['approve', 'reject'];
    if (!validActions.includes(action)) {
      return NextResponse.json({ error: "Action tidak valid. Gunakan: approve atau reject" }, { status: 400 });
    }

    const newStatus = action === 'approve' ? 'approved' : 'rejected';

    // Transaction to update seller profile and user role
    await prisma.$transaction(async (tx) => {
      const seller = await tx.sellerProfile.update({
        where: { id: sellerId },
        data: {
          applicationStatus: newStatus,
          applicationReviewedById: session.userId,
          applicationReviewedAt: new Date(),
        },
      });

      if (newStatus === 'approved') {
        await tx.user.update({
          where: { id: seller.userId },
          data: { role: 'seller' },
        });
      }
    });

    return NextResponse.json({ message: "Berhasil diproses" });
  } catch (error: any) {
    console.error("Admin approval error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
