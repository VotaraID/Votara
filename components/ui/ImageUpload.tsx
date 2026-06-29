"use client";

import React, { useState, useRef } from "react";
import ReactCrop, { type Crop, centerCrop, makeAspectCrop } from "react-image-crop";
import "react-image-crop/dist/ReactCrop.css";
import { UploadCloud, Image as ImageIcon, CheckCircle, Loader2 } from "lucide-react";
import styles from "./ImageUpload.module.css";

interface ImageUploadProps {
  onUploadSuccess: (url: string) => void;
  aspectRatio?: number;
  recommendedText?: string;
  defaultUrl?: string;
}

function centerAspectCrop(mediaWidth: number, mediaHeight: number, aspect: number) {
  return centerCrop(
    makeAspectCrop(
      {
        unit: "px",
        width: mediaWidth * 0.9,
      },
      aspect,
      mediaWidth,
      mediaHeight
    ),
    mediaWidth,
    mediaHeight
  );
}

export function ImageUpload({ onUploadSuccess, aspectRatio, recommendedText, defaultUrl }: ImageUploadProps) {
  const [imgSrc, setImgSrc] = useState("");
  const [crop, setCrop] = useState<Crop>();
  const [isCropping, setIsCropping] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedUrl, setUploadedUrl] = useState(defaultUrl || "");
  const [error, setError] = useState("");

  const imgRef = useRef<HTMLImageElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const onSelectFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      setError("");

      if (file.size > 2 * 1024 * 1024) {
        setError("Ukuran gambar maksimal 2MB.");
        return;
      }
      
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        setError("Format gambar harus JPEG, PNG, atau WEBP.");
        return;
      }

      const reader = new FileReader();
      reader.addEventListener("load", () => {
        setImgSrc(reader.result?.toString() || "");
        setIsCropping(true);
        setUploadedUrl("");
      });
      reader.readAsDataURL(file);
    }
  };

  const onImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    if (aspectRatio) {
      const { width, height } = e.currentTarget;
      setCrop(centerAspectCrop(width, height, aspectRatio));
    }
  };

  const handleUploadCrop = async () => {
    if (!imgRef.current) return;
    
    setIsUploading(true);
    setError("");

    try {
      // If no crop is selected (or no aspect ratio enforced), we just upload the original if needed,
      // but usually react-image-crop handles it. We will draw the cropped area to canvas.
      const canvas = document.createElement("canvas");
      const scaleX = imgRef.current.naturalWidth / imgRef.current.width;
      const scaleY = imgRef.current.naturalHeight / imgRef.current.height;

      let cropArea = crop || { unit: "px", x: 0, y: 0, width: imgRef.current.width, height: imgRef.current.height };

      // Convert percentage crop to pixel crop relative to the displayed image
      if (cropArea.unit === "%") {
        cropArea = {
          unit: "px",
          x: (cropArea.x / 100) * imgRef.current.width,
          y: (cropArea.y / 100) * imgRef.current.height,
          width: (cropArea.width / 100) * imgRef.current.width,
          height: (cropArea.height / 100) * imgRef.current.height,
        };
      }
      
      canvas.width = cropArea.width * scaleX;
      canvas.height = cropArea.height * scaleY;
      const ctx = canvas.getContext("2d");

      if (!ctx) throw new Error("No 2d context");

      ctx.drawImage(
        imgRef.current,
        cropArea.x * scaleX,
        cropArea.y * scaleY,
        cropArea.width * scaleX,
        cropArea.height * scaleY,
        0,
        0,
        cropArea.width * scaleX,
        cropArea.height * scaleY
      );

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.9));
      if (!blob) throw new Error("Gagal membuat gambar hasil crop.");

      const formData = new FormData();
      formData.append("file", blob, "upload.webp");

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengunggah gambar");

      setUploadedUrl(data.url);
      onUploadSuccess(data.url);
      setIsCropping(false);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsUploading(false);
    }
  };

  if (isCropping) {
    return (
      <div className={styles.container}>
        <div className={styles.cropWrapper}>
          <ReactCrop
            crop={crop}
            onChange={(c) => setCrop(c)}
            aspect={aspectRatio}
          >
            <img 
              ref={imgRef} 
              src={imgSrc} 
              alt="Crop" 
              onLoad={onImageLoad} 
              className={styles.cropImage}
            />
          </ReactCrop>
        </div>
        
        {error && <p className={styles.errorText}>{error}</p>}

        <div className={styles.actions}>
          <button 
            type="button" 
            className={styles.cancelBtn} 
            onClick={() => setIsCropping(false)}
            disabled={isUploading}
          >
            Batal
          </button>
          <button 
            type="button" 
            className={styles.uploadBtn} 
            onClick={handleUploadCrop}
            disabled={isUploading}
          >
            {isUploading ? <><Loader2 className={styles.spin} size={16} /> Mengunggah...</> : "Potong & Unggah"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {uploadedUrl ? (
        <div className={styles.uploadedView}>
          <img src={uploadedUrl} alt="Uploaded" className={styles.previewImage} style={{ aspectRatio: aspectRatio || "auto" }} />
          <div className={styles.uploadedOverlay}>
            <span className={styles.successBadge}><CheckCircle size={14} /> Terunggah</span>
            <button type="button" className={styles.changeBtn} onClick={() => fileInputRef.current?.click()}>
              Ganti Gambar
            </button>
          </div>
        </div>
      ) : (
        <div className={styles.dropzone} onClick={() => fileInputRef.current?.click()}>
          <UploadCloud size={32} className={styles.icon} />
          <p className={styles.title}>Klik untuk mengunggah gambar</p>
          <p className={styles.subtitle}>Maksimal 2MB. Format: JPEG, PNG, WEBP.</p>
          {recommendedText && <p className={styles.recommendation}><ImageIcon size={12} /> {recommendedText}</p>}
        </div>
      )}
      
      {error && <p className={styles.errorText}>{error}</p>}

      <input
        type="file"
        ref={fileInputRef}
        onChange={onSelectFile}
        accept="image/jpeg, image/png, image/webp"
        style={{ display: "none" }}
      />
    </div>
  );
}
