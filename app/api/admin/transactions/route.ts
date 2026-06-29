import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

export async function GET() {
  try {
    const session = await verifySession();
    if (!session || (session.role !== "admin" && session.role !== "superadmin")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Ambil semua transaksi di platform
    const transactions = await prisma.transaction.findMany({
      include: {
        event: {
          select: {
            title: true,
            type: true,
            seller: {
              select: {
                brandName: true
              }
            }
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
    console.error("Fetch admin transactions error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
