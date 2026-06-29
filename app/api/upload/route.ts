import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { verifySession } from "@/lib/auth";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * Validate actual file content by checking magic bytes (file signature).
 * Prevents MIME type spoofing attacks.
 */
function validateMagicBytes(buffer: Buffer, declaredType: string): boolean {
  if (buffer.length < 4) return false;

  // JPEG: starts with FF D8 FF
  if (declaredType === "image/jpeg") {
    return buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF;
  }

  // PNG: starts with 89 50 4E 47
  if (declaredType === "image/png") {
    return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47;
  }

  // WebP: starts with RIFF....WEBP
  if (declaredType === "image/webp") {
    return (
      buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46 &&
      buffer.length >= 12 &&
      buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50
    );
  }

  return false;
}

export async function POST(req: NextRequest) {
  try {
    const session = await verifySession();
    if (!session || (session.role !== "seller" && session.role !== "admin" && session.role !== "superadmin")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "Tidak ada file yang diunggah" }, { status: 400 });
    }

    // Validation: Check size (Max 2MB)
    const MAX_SIZE = 2 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: "Ukuran file maksimal 2MB" }, { status: 400 });
    }

    // Validation: Check declared MIME type
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: "Format file harus JPEG, PNG, atau WEBP" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Validation: Check actual file content (magic bytes) to prevent MIME spoofing
    if (!validateMagicBytes(buffer, file.type)) {
      return NextResponse.json({ error: "Konten file tidak sesuai dengan format yang dideklarasikan" }, { status: 400 });
    }

    // Konversi buffer menjadi format URI Base64 untuk Cloudinary
    const base64Image = `data:${file.type};base64,${buffer.toString("base64")}`;

    // Upload ke Cloudinary
    const uploadResponse = await cloudinary.uploader.upload(base64Image, {
      folder: "votara_uploads", // Folder di dashboard Cloudinary
    });

    return NextResponse.json({ url: uploadResponse.secure_url });

  } catch (error: any) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: "Terjadi kesalahan saat mengunggah file ke cloud" }, { status: 500 });
  }
}
