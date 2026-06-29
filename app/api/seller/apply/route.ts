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
    const { brandName, description, bankName, bankAccountNumber } = body;

    if (!brandName || !bankName || !bankAccountNumber) {
      return NextResponse.json(
        { error: "Nama Brand, Nama Bank, dan Nomor Rekening wajib diisi" },
        { status: 400 }
      );
    }

    // Check if seller profile already exists
    const existingSeller = await prisma.sellerProfile.findUnique({
      where: { userId: session.userId },
    });

    if (existingSeller) {
      return NextResponse.json(
        { error: "Anda sudah memiliki profil seller atau pengajuan sedang diproses" },
        { status: 400 }
      );
    }

    // Create Seller Profile with 'pending' status
    const sellerProfile = await prisma.sellerProfile.create({
      data: {
        userId: session.userId,
        brandName,
        description,
        bankName,
        bankAccountNumber,
        applicationStatus: "pending",
        kycStatus: "not_submitted",
      },
    });

    return NextResponse.json(
      { message: "Pengajuan berhasil dikirim dan sedang menunggu persetujuan Admin" },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Seller apply error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
