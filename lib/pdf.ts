import { jsPDF } from "jspdf";
import QRCode from "qrcode";

/**
 * Generate a real PDF E-Ticket with embedded QR Code.
 * Returns the PDF as a Buffer.
 */
export async function generateTicketPdf(ticketData: any): Promise<Buffer> {
  console.log(`[PDF Service] Generating PDF for ticket ${ticketData.id}...`);

  // Generate QR Code as base64 PNG
  const qrDataUrl = await QRCode.toDataURL(ticketData.qrCodeHash, {
    width: 200,
    margin: 1,
    color: { dark: "#000000", light: "#ffffff" },
  });

  // Create PDF (A5 landscape-ish for ticket feel)
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a5" });
  const pageWidth = doc.internal.pageSize.getWidth();

  // --- Header Band ---
  doc.setFillColor(17, 17, 17);
  doc.rect(0, 0, pageWidth, 28, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text("VOTARA E-TICKET", pageWidth / 2, 18, { align: "center" });

  // --- Event Title ---
  doc.setTextColor(17, 17, 17);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text(ticketData.eventName, pageWidth / 2, 45, { align: "center", maxWidth: pageWidth - 20 });

  // --- Category ---
  doc.setFontSize(12);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(120, 120, 120);
  doc.text(`Kategori: ${ticketData.categoryName}`, pageWidth / 2, 55, { align: "center" });

  // --- Separator ---
  doc.setDrawColor(220, 220, 220);
  doc.setLineDashPattern([2, 2], 0);
  doc.line(15, 62, pageWidth - 15, 62);

  // --- QR Code ---
  const qrSize = 50;
  const qrX = (pageWidth - qrSize) / 2;
  doc.addImage(qrDataUrl, "PNG", qrX, 68, qrSize, qrSize);

  // --- QR Hash ---
  doc.setLineDashPattern([], 0);
  doc.setFontSize(8);
  doc.setTextColor(100, 100, 100);
  doc.setFont("courier", "normal");
  doc.text(ticketData.qrCodeHash, pageWidth / 2, 125, { align: "center" });

  // --- Instructions ---
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(150, 150, 150);
  doc.text("Tunjukkan QR Code ini kepada panitia saat memasuki venue.", pageWidth / 2, 135, { align: "center" });
  doc.text("Simpan file ini sebagai bukti tiket Anda.", pageWidth / 2, 141, { align: "center" });

  // --- Footer ---
  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setFillColor(245, 245, 245);
  doc.rect(0, pageHeight - 15, pageWidth, 15, "F");
  doc.setFontSize(7);
  doc.setTextColor(170, 170, 170);
  doc.text("Powered by Votara — Platform E-Voting & E-Ticket", pageWidth / 2, pageHeight - 6, { align: "center" });

  // Convert to Buffer
  const pdfOutput = doc.output("arraybuffer");
  const pdfBuffer = Buffer.from(pdfOutput);

  console.log(`[PDF Service] PDF generated (${(pdfBuffer.length / 1024).toFixed(1)} KB)`);
  return pdfBuffer;
}
