import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";
import bcrypt from "bcrypt";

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

    const organizers = await prisma.organizerProfile.findMany({
      where: { sellerId: sellerProfile.id },
      include: {
        user: true,
        _count: { select: { assignments: true, ticketsScanned: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    const formatted = organizers.map(org => ({
      id: org.id,
      userId: org.userId,
      fullName: org.user.fullName,
      email: org.user.email,
      isActive: org.isActive,
      assignedEvents: org._count.assignments,
      ticketsScanned: org._count.ticketsScanned,
    }));

    return NextResponse.json(formatted, { status: 200 });

  } catch (error) {
    console.error("Get organizers error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await verifySession();
    if (!session || session.role !== "seller") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { fullName, email, password } = body;

    if (!fullName || !email || !password) {
      return NextResponse.json({ error: "Data tidak lengkap" }, { status: 400 });
    }

    const sellerProfile = await prisma.sellerProfile.findUnique({
      where: { userId: session.userId }
    });

    if (!sellerProfile) {
      return NextResponse.json({ error: "Profil seller tidak ditemukan" }, { status: 404 });
    }

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json({ error: "Email sudah terdaftar di sistem" }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const newOrganizer = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          fullName,
          email,
          passwordHash,
          role: "organizer",
          status: "active",
          wallet: {
            create: {
              balance: 0,
            }
          }
        }
      });

      const profile = await tx.organizerProfile.create({
        data: {
          userId: user.id,
          sellerId: sellerProfile.id,
          isActive: true,
        }
      });

      return { user, profile };
    });

    return NextResponse.json({ message: "Akun Organizer berhasil dibuat" }, { status: 201 });

  } catch (error) {
    console.error("Create organizer error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
