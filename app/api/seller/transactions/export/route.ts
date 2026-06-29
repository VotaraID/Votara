import { NextResponse } from "next/server";
import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import * as xlsx from "xlsx";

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
      return NextResponse.json({ error: "Seller profile not found" }, { status: 404 });
    }

    // Get search parameters
    const url = new URL(request.url);
    const q = url.searchParams.get("q") || "";
    const status = url.searchParams.get("status") || "all";
    const type = url.searchParams.get("type") || "all";

    // Build where clause
    const where: any = {
      event: { sellerId: sellerProfile.id },
    };

    if (q) {
      where.OR = [
        { event: { title: { contains: q, mode: 'insensitive' } } },
        { user: { fullName: { contains: q, mode: 'insensitive' } } },
        { user: { email: { contains: q, mode: 'insensitive' } } },
        { guestEmail: { contains: q, mode: 'insensitive' } }
      ];
    }

    if (status !== 'all') {
      where.paymentStatus = status;
    }

    if (type !== 'all') {
      where.event = {
        ...where.event,
        type: type,
      };
    }

    const transactions = await prisma.transaction.findMany({
      where,
      include: {
        event: { select: { title: true, type: true } },
        user: { select: { fullName: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Transform data for Excel
    const data = transactions.map(tx => ({
      "Tanggal": new Date(tx.createdAt).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
      "Event": tx.event.title,
      "Tipe": tx.event.type.toUpperCase(),
      "Nama Pembeli": tx.user?.fullName || "Guest",
      "Email Pembeli": tx.user?.email || tx.guestEmail,
      "Total Transaksi (Rp)": Number(tx.amount),
      "Potongan Komisi (Rp)": Number(tx.commissionAmount),
      "Pendapatan Bersih (Rp)": Number(tx.sellerNetAmount),
      "Status": tx.paymentStatus.toUpperCase(),
    }));

    // Create workbook and worksheet
    const worksheet = xlsx.utils.json_to_sheet(data);
    
    // Auto-fit columns
    const wscols = [
      { wch: 20 }, // Tanggal
      { wch: 30 }, // Event
      { wch: 15 }, // Tipe
      { wch: 25 }, // Nama Pembeli
      { wch: 25 }, // Email Pembeli
      { wch: 20 }, // Total
      { wch: 20 }, // Potongan
      { wch: 20 }, // Bersih
      { wch: 15 }, // Status
    ];
    worksheet["!cols"] = wscols;

    const workbook = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(workbook, worksheet, "Transaksi Seller");

    // Generate buffer
    const buf = xlsx.write(workbook, { type: "buffer", bookType: "xlsx" });

    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="Laporan_Transaksi_Seller.xlsx"',
      },
    });
  } catch (error: any) {
    console.error("Export Error:", error);
    return NextResponse.json({ error: "Terjadi kesalahan saat membuat file export." }, { status: 500 });
  }
}
