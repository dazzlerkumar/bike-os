"use client";

import { Camera, Trash2, X } from "lucide-react";
import { useRef, useState } from "react";
import { compressImage } from "@/lib/image-compress";

interface PhotoAttachmentFieldProps {
  label: string;
  value?: string;
  onChange: (dataUrl: string | undefined) => void;
}

export function PhotoAttachmentField({
  label,
  value,
  onChange,
}: PhotoAttachmentFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [compressing, setCompressing] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCompressing(true);
    try {
      const compressed = await compressImage(file, 1200, 0.72);
      onChange(compressed);
    } catch {
      // ignore invalid image
    } finally {
      setCompressing(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
          <Camera className="size-3.5 text-glacier-blue" />
          <span>{label}</span>
        </span>
        {!value && (
          <button
            type="button"
            disabled={compressing}
            onClick={() => inputRef.current?.click()}
            className="text-xs font-semibold text-sky-950 dark:text-sky-200 hover:underline"
          >
            {compressing ? "Compressing..." : "+ Attach photo"}
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {value && (
        <div className="flex items-center gap-3 rounded-xl border border-border bg-background/60 p-2">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="size-16 shrink-0 rounded-lg overflow-hidden border border-border bg-muted cursor-pointer p-0 block"
            title="View photo"
          >
            {/* biome-ignore lint/performance/noImgElement: compressed local base64 photo */}
            <img src={value} alt={label} className="size-full object-cover" />
          </button>

          <div className="flex-1 min-w-0 text-xs text-muted-foreground">
            <span className="block font-medium text-foreground truncate">
              Compressed JPEG attached
            </span>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="text-[11px] font-semibold text-sky-950 dark:text-sky-200 hover:underline mr-3"
            >
              Replace
            </button>
          </div>

          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-racing-red/10 hover:text-racing-red"
            title="Remove photo"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      )}

      {previewOpen && value && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <div className="relative max-w-lg w-full rounded-2xl overflow-hidden bg-black">
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="absolute top-3 right-3 size-8 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-white/20"
            >
              <X className="size-4" />
            </button>
            {/* biome-ignore lint/performance/noImgElement: fullscreen photo preview */}
            <img
              src={value}
              alt={label}
              className="w-full max-h-[80vh] object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
