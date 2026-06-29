import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const session = await verifySession();
    if (!session || session.role !== "seller") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const sellerProfile = await prisma.sellerProfile.findUnique({
      where: { userId: session.userId }
    });

    if (!sellerProfile) {
      return NextResponse.json({ error: "Profil seller tidak ditemukan" }, { status: 404 });
    }

    // Ambil semua transaksi untuk event milik seller ini
    const transactions = await prisma.transaction.findMany({
      where: {
        event: {
          sellerId: sellerProfile.id
        }
      },
      include: {
        event: {
          select: {
            title: true,
            type: true
          }
        },
        user: {
          select: {
            fullName: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    return NextResponse.json({ transactions });
  } catch (error) {
    console.error("Fetch seller transactions error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
