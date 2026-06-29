import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const session = await verifySession();
    if (!session || session.role !== "seller") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const seller = await prisma.sellerProfile.findUnique({
      where: { userId: session.userId },
    });

    if (!seller || seller.applicationStatus !== "approved") {
      return NextResponse.json({ error: "Seller profile not approved" }, { status: 403 });
    }

    const body = await request.json();
    const { title, description, bannerUrl, startDate, endDate, categories } = body;

    // Validation
    if (!title || !startDate || !endDate || !categories || !Array.isArray(categories) || categories.length === 0) {
      return NextResponse.json({ error: "Data tidak lengkap. Minimal 1 kategori." }, { status: 400 });
    }

    for (const cat of categories) {
      if (!cat.name || !cat.pricePerVote || isNaN(parseFloat(cat.pricePerVote)) || parseFloat(cat.pricePerVote) <= 0) {
        return NextResponse.json({ error: `Kategori ${cat.name || 'tanpa nama'} memiliki data/harga tidak valid.` }, { status: 400 });
      }
      if (!cat.candidates || cat.candidates.length < 2) {
        return NextResponse.json({ error: `Kategori ${cat.name} minimal harus memiliki 2 kandidat.` }, { status: 400 });
      }
    }

    // Create Event using Transaction
    await prisma.$transaction(async (tx) => {
      // 1. Create Base Event
      const event = await tx.event.create({
        data: {
          sellerId: seller.id,
          type: "voting",
          title,
          description: description || null,
          bannerUrl: bannerUrl || null,
          status: "pending", // Sesuai PRD, event harus diapprove Admin
          startDate: new Date(startDate),
          endDate: new Date(endDate),
        },
      });

      // 2. Create Voting Event Details
      const votingEvent = await tx.votingEvent.create({
        data: {
          eventId: event.id,
        },
      });

      // 3. Create Categories and Candidates
      for (const cat of categories) {
        const votingCategory = await tx.votingCategory.create({
          data: {
            votingEventId: votingEvent.id,
            name: cat.name,
            pricePerVote: parseFloat(cat.pricePerVote),
          }
        });

        await tx.candidate.createMany({
          data: cat.candidates.map((c: any, i: number) => ({
            votingCategoryId: votingCategory.id,
            name: c.name,
            description: c.description || null,
            photoUrl: c.photoUrl || null,
            displayOrder: i,
          })),
        });
      }
    });

    return NextResponse.json({ message: "Event berhasil dibuat dan menunggu persetujuan." }, { status: 201 });
  } catch (error: any) {
    console.error("Create voting event error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
