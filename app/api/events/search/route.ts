import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") || "";
    const type = searchParams.get("type") || "all"; // all, voting, ticket
    const page = parseInt(searchParams.get("page") || "1");
    const limit = 12;
    const skip = (page - 1) * limit;

    const where: any = {
      status: "published",
      endDate: { gte: new Date() },
    };

    if (q) {
      where.title = { contains: q, mode: "insensitive" };
    }

    if (type !== "all") {
      where.type = type;
    }

    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where,
        include: {
          votingEvent: { include: { categories: true } },
          ticketEvent: { include: { categories: true } },
          seller: true,
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.event.count({ where }),
    ]);

    const results = events.map(event => ({
      id: event.id,
      type: event.type,
      title: event.title,
      bannerUrl: event.bannerUrl,
      startDate: event.startDate,
      endDate: event.endDate,
      sellerName: event.seller.brandName,
      price: event.type === "voting"
        ? event.votingEvent?.categories?.length
          ? `Mulai Rp ${Math.min(...event.votingEvent.categories.map((c: any) => Number(c.pricePerVote))).toLocaleString("id-ID")} / vote`
          : "TBA"
        : event.ticketEvent?.categories?.length
          ? `Mulai Rp ${Math.min(...event.ticketEvent.categories.map((c: any) => Number(c.price))).toLocaleString("id-ID")}`
          : "Gratis",
      meta: event.type === "voting"
        ? `Berakhir: ${new Date(event.endDate).toLocaleDateString("id-ID")}`
        : `${event.ticketEvent?.location || ''} • ${new Date(event.startDate).toLocaleDateString("id-ID")}`,
    }));

    return NextResponse.json({
      events: results,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error: any) {
    console.error("Search error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
