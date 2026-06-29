import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

export async function PUT(request: Request) {
  try {
    const session = await verifySession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { fullName, phone } = body;

    if (!fullName) {
      return NextResponse.json({ error: "Nama lengkap tidak boleh kosong" }, { status: 400 });
    }

    const updatedUser = await prisma.user.update({
      where: { id: session.userId },
      data: {
        fullName,
        phone: phone || null,
      },
    });

    return NextResponse.json({ 
      message: "Profil berhasil diperbarui", 
      user: {
        fullName: updatedUser.fullName,
        phone: updatedUser.phone
      }
    });

  } catch (error) {
    console.error("Profile update error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
