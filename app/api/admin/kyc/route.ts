import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const session = await verifySession();
    if (!session || (session.role !== "admin" && session.role !== "superadmin")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { kycId, action, rejectionReason } = body;

    if (!kycId || !action || !["approve", "reject"].includes(action)) {
      return NextResponse.json({ error: "Data tidak valid" }, { status: 400 });
    }

    const kycDoc = await prisma.kycDocument.findUnique({
      where: { id: kycId },
      include: { seller: true }
    });

    if (!kycDoc) {
      return NextResponse.json({ error: "Dokumen KYC tidak ditemukan" }, { status: 404 });
    }

    if (kycDoc.status !== "pending") {
      return NextResponse.json({ error: "Status dokumen tidak dapat diubah" }, { status: 400 });
    }

    const newStatus = action === "approve" ? "approved" : "rejected";

    await prisma.$transaction(async (tx) => {
      await tx.kycDocument.update({
        where: { id: kycId },
        data: {
          status: newStatus,
          rejectionReason: action === "reject" ? rejectionReason : null,
          reviewedById: session.userId,
          reviewedAt: new Date(),
        }
      });

      await tx.sellerProfile.update({
        where: { id: kycDoc.sellerId },
        data: {
          kycStatus: newStatus,
          kycReviewedById: session.userId,
          kycReviewedAt: new Date(),
        }
      });
    });

    return NextResponse.json({ message: `KYC berhasil di-${action}` }, { status: 200 });

  } catch (error) {
    console.error("KYC review error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
