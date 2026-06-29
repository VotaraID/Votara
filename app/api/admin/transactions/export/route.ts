import { NextResponse } from "next/server";
import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import * as xlsx from "xlsx";

export async function GET(request: Request) {
  try {
    const session = await verifySession();
    if (!session || (session.role !== "admin" && session.role !== "superadmin")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const transactions = await prisma.transaction.findMany({
      include: {
        event: { 
          select: { 
            title: true, 
            type: true,
            seller: { select: { brandName: true } }
          } 
        },
        user: { select: { fullName: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Transform data for Excel
    const data = transactions.map(tx => ({
      "Tanggal": new Date(tx.createdAt).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
      "Nama Event": tx.event.title,
      "Tipe Event": tx.event.type.toUpperCase(),
      "Seller": tx.event.seller.brandName,
      "Nama Pembeli": tx.user?.fullName || "Guest",
      "Email Pembeli": tx.user?.email || tx.guestEmail,
      "Total Pembayaran (Rp)": Number(tx.amount),
      "Komisi Platform (Rp)": Number(tx.commissionAmount),
      "Pendapatan Seller (Rp)": Number(tx.sellerNetAmount),
      "Status": tx.paymentStatus.toUpperCase(),
      "Gateway ID": tx.paymentGatewayOrderId || "-",
    }));

    // Create workbook and worksheet
    const worksheet = xlsx.utils.json_to_sheet(data);
    
    // Auto-fit columns
    const wscols = [
      { wch: 20 }, // Tanggal
      { wch: 30 }, // Nama Event
      { wch: 15 }, // Tipe Event
      { wch: 20 }, // Seller
      { wch: 25 }, // Nama Pembeli
      { wch: 25 }, // Email Pembeli
      { wch: 20 }, // Total
      { wch: 20 }, // Komisi
      { wch: 20 }, // Pendapatan
      { wch: 15 }, // Status
      { wch: 35 }, // Gateway ID
    ];
    worksheet["!cols"] = wscols;

    const workbook = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(workbook, worksheet, "Transaksi Admin");

    // Generate buffer
    const buf = xlsx.write(workbook, { type: "buffer", bookType: "xlsx" });

    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="Laporan_Transaksi_Admin.xlsx"',
      },
    });
  } catch (error: any) {
    console.error("Export Error:", error);
    return NextResponse.json({ error: "Terjadi kesalahan saat membuat file export." }, { status: 500 });
  }
}
