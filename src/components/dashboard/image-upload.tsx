"use client";

import { useT } from "@/components/i18n/i18n-provider";
import * as React from "react";
import { ImagePlus, LoaderCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { FillImage } from "@/components/marketplace/media-image";
import { Button } from "@/components/ui/button";
import { isDemoMode } from "@/lib/env";
import { MEDIA_BUCKET, createClient } from "@/lib/supabase/client";
import { cn, initials } from "@/lib/utils";

export type ImageKind = "logo" | "cover" | "product" | "avatar";

/**
 * Longest side after resizing. Demo mode keeps images as data URLs inside
 * server-action payloads, so they are kept smaller there.
 */
const MAX_SIDE: Record<ImageKind, { storage: number; demo: number }> = {
  logo: { storage: 512, demo: 320 },
  avatar: { storage: 400, demo: 240 },
  product: { storage: 1400, demo: 800 },
  cover: { storage: 2000, demo: 1200 },
};

const ACCEPT = "image/jpeg,image/png,image/webp";

/** Errors whose message is safe to show to the user. */
class UploadError extends Error {}
const MAX_INPUT_BYTES = 20 * 1024 * 1024;

async function decodeImage(file: File): Promise<{ source: CanvasImageSource; width: number; height: number; done: () => void }> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return { source: bitmap, width: bitmap.width, height: bitmap.height, done: () => bitmap.close() };
    } catch {
      // fall back to <img>
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new window.Image();
    img.src = url;
    await img.decode();
    return { source: img, width: img.naturalWidth, height: img.naturalHeight, done: () => {} };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * Resizes and re-encodes in the browser. Keeps uploads small and strips
 * metadata such as GPS positions from phone photos.
 */
async function compressImage(file: File, kind: ImageKind, demo: boolean): Promise<Blob> {
  const image = await decodeImage(file);
  try {
    const maxSide = demo ? MAX_SIDE[kind].demo : MAX_SIDE[kind].storage;
    const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("canvas");
    context.drawImage(image.source, 0, 0, canvas.width, canvas.height);

    const quality = demo ? 0.78 : 0.85;
    const webp = await canvasToBlob(canvas, "image/webp", quality);
    if (webp?.type === "image/webp") return webp;
    // Browsers without WebP encoding (older Safari): PNG keeps logo transparency, JPEG for photos.
    if (kind === "logo") {
      const png = await canvasToBlob(canvas, "image/png", 1);
      if (png && png.size < 900_000) return png;
    }
    context.globalCompositeOperation = "destination-over";
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    const jpeg = await canvasToBlob(canvas, "image/jpeg", quality);
    if (!jpeg) throw new Error("encode");
    return jpeg;
  } finally {
    image.done();
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function uploadToStorage(blob: Blob, kind: ImageKind): Promise<string> {
  const supabase = createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) throw new UploadError("Du är utloggad – logga in igen för att ladda upp bilder.");
  const extension = blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg";
  const id =
    typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  const path = `${userId}/${kind}/${id}.${extension}`;
  const { error } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(path, blob, { contentType: blob.type, cacheControl: "31536000", upsert: false });
  if (error) throw new UploadError("Uppladdningen misslyckades. Försök igen.");
  return supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
}

/** Picks, compresses and uploads an image; reports the stored URL (or data URL in demo mode). */
export function ImageUpload({
  kind,
  value,
  onChange,
  label,
  name = "",
  error,
  className,
}: {
  kind: ImageKind;
  value: string | null;
  onChange: (url: string | null) => void;
  /** Accessible name, e.g. "Logotyp". */
  label: string;
  /** Used for the initials fallback of logos/avatars. */
  name?: string;
  error?: string;
  className?: string;
}) {
  const t = useT();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [busy, setBusy] = React.useState(false);
  const [dragOver, setDragOver] = React.useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!ACCEPT.split(",").includes(file.type)) {
      toast.error(t("Använd en bild i formatet JPG, PNG eller WebP."));
      return;
    }
    if (file.size > MAX_INPUT_BYTES) {
      toast.error(t("Bilden är för stor (max 20 MB)."));
      return;
    }
    setBusy(true);
    try {
      const demo = isDemoMode();
      const blob = await compressImage(file, kind, demo);
      onChange(demo ? await blobToDataUrl(blob) : await uploadToStorage(blob, kind));
    } catch (err) {
      toast.error(err instanceof UploadError ? t(err.message) : t("Kunde inte läsa bilden. Prova en annan bild."));
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const round = kind === "avatar";
  const square = kind === "logo" || kind === "avatar";

  return (
    <div className={cn("grid gap-2", className)}>
      <div
        className={cn(
          "group relative overflow-hidden border-2 border-dashed bg-secondary/40 transition",
          round ? "size-20 rounded-full" : square ? "size-28 rounded-3xl" : kind === "cover" ? "aspect-[16/6] w-full rounded-3xl" : "aspect-[4/3] w-full rounded-2xl",
          dragOver ? "border-brand bg-brand-soft/60" : "border-border",
          error && "border-destructive",
        )}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          void handleFile(e.dataTransfer.files[0]);
        }}
      >
        {value ? (
          <FillImage src={value} alt={label} sizes={square ? "112px" : "(min-width: 768px) 640px, 100vw"} />
        ) : (
          <span className="absolute inset-0 grid place-items-center p-2 text-center text-xs font-semibold text-muted-foreground">
            {square && name ? (
              <span className="text-2xl font-bold text-brand-strong">{initials(name)}</span>
            ) : (
              <span className="flex flex-col items-center gap-1.5">
                <ImagePlus className="size-6" aria-hidden />
                {kind === "cover" ? t("Dra hit en omslagsbild") : t("Dra hit en bild")}
              </span>
            )}
          </span>
        )}
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="absolute inset-0 cursor-pointer outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          aria-label={value ? t("Byt {vad}", { vad: label.toLowerCase() }) : t("Ladda upp {vad}", { vad: label.toLowerCase() })}
        />
        {busy && (
          <span className="absolute inset-0 grid place-items-center bg-background/70">
            <LoaderCircle className="size-6 animate-spin text-brand-strong" aria-hidden />
            <span className="sr-only">{t("Laddar upp…")}</span>
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <Button type="button" size="sm" variant="outline" onClick={() => inputRef.current?.click()} disabled={busy}>
          <ImagePlus /> {value ? t("Byt bild") : t("Välj bild")}
        </Button>
        {value && (
          <Button type="button" size="sm" variant="ghost" onClick={() => onChange(null)} disabled={busy}>
            <Trash2 /> {t("Ta bort")}
          </Button>
        )}
      </div>
      {error && <p className="text-xs font-medium text-destructive">{error}</p>}
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => void handleFile(e.target.files?.[0])}
      />
    </div>
  );
}
