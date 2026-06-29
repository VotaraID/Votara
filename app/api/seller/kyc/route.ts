import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";
import { encryptPII } from "@/lib/encryption";

export async function POST(request: Request) {
  try {
    const session = await verifySession();
    if (!session || session.role !== "seller") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { ktpPhotoPath, selfiePhotoPath, fullName, nik, birthDate, address } = body;

    if (!ktpPhotoPath || !selfiePhotoPath || !fullName || !nik || !birthDate || !address) {
      return NextResponse.json({ error: "Data tidak lengkap" }, { status: 400 });
    }

    const sellerProfile = await prisma.sellerProfile.findUnique({
      where: { userId: session.userId }
    });

    if (!sellerProfile) {
      return NextResponse.json({ error: "Profil seller tidak ditemukan" }, { status: 404 });
    }

    if (sellerProfile.kycStatus === "approved") {
      return NextResponse.json({ error: "KYC Anda sudah disetujui" }, { status: 400 });
    }

    // Wrap in transaction
    await prisma.$transaction(async (tx) => {
      // 1. Mark older pending KYC as rejected (if user resubmits)
      await tx.kycDocument.updateMany({
        where: { sellerId: sellerProfile.id, status: "pending" },
        data: { status: "rejected", rejectionReason: "Digantikan oleh pengajuan baru" }
      });

      // 2. Create new KYC Document (NIK encrypted at rest)
      const encryptedNik = encryptPII(nik);
      await tx.kycDocument.create({
        data: {
          sellerId: sellerProfile.id,
          ktpPhotoPath,
          selfiePhotoPath,
          fullName,
          nik: encryptedNik,
          birthDate: new Date(birthDate),
          address,
        }
      });

      // 3. Update SellerProfile status
      await tx.sellerProfile.update({
        where: { id: sellerProfile.id },
        data: {
          kycStatus: "pending",
          kycSubmittedAt: new Date(),
        }
      });
    });

    return NextResponse.json({ message: "Dokumen KYC berhasil diajukan" }, { status: 201 });

  } catch (error) {
    console.error("KYC submission error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
