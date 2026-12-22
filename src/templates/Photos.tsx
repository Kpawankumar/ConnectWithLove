import { useEffect, useState } from "react";
import Image from "next/image";
import { Upload, RotateCw, Trash2, ArrowDown, ArrowUp } from "lucide-react";
import { api, explain } from "@/lib/api";
import type { Draft } from "./draft";
function send(id: string, blob: Blob, progress: (v: number) => void) {
  return new Promise<{ id: string; src: string }>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/upload?draft=" + id);
    xhr.responseType = "json";
    xhr.upload.onprogress = (e) =>
      progress(Math.round((100 * e.loaded) / e.total));
    xhr.onerror = () => reject(Error("Upload interrupted."));
    xhr.onload = () =>
      xhr.status === 200
        ? resolve(xhr.response)
        : reject(Error(xhr.response?.error || "Upload failed."));
    xhr.send(blob);
  });
}
export default function Photos({
  id,
  limit,
  photos,
  images,
  change,
  busy,
  onImage,
}: {
  id: string;
  limit: number;
  photos: Draft["photos"];
  images: Record<string, string>;
  change: (photos: Draft["photos"]) => void;
  busy: (v: boolean) => void;
  onImage: (id: string, src: string) => void;
}) {
  const [queue, select] = useState<File[]>([]),
    [angle, rotate] = useState(0),
    [zoom, crop] = useState(1),
    [error, warn] = useState(""),
    [progress, set] = useState<number>(),
    [url, display] = useState("");
  const file = queue[0];
  useEffect(() => {
    if (!file) return;
    const src = URL.createObjectURL(file);
    const frame = requestAnimationFrame(() => display(src));
    return () => {
      cancelAnimationFrame(frame);
      URL.revokeObjectURL(src);
    };
  }, [file]);
  async function choose(files: FileList | null) {
    if (!files?.length) return;
    const chosen = Array.from(files);
    if (chosen.length + photos.length > limit)
      return warn("Choose up to " + (limit - photos.length) + " more photos.");
    for (const [index, f] of chosen.entries()) {
      if (!f.type) {
        // Some WebKit file pickers omit MIME information.
        const header = new Uint8Array(await f.slice(0, 12).arrayBuffer());
        const magic = String.fromCharCode(...header);
        const type = magic.startsWith("\xff\xd8\xff")
          ? "image/jpeg"
          : magic.startsWith("\x89PNG\r\n\x1a\n")
            ? "image/png"
            : magic.startsWith("RIFF") && magic.endsWith("WEBP")
              ? "image/webp"
              : "";
        chosen[index] = new File([f], f.name, { type });
      }
      if (
        !["image/jpeg", "image/png", "image/webp"].includes(
          chosen[index].type,
        ) ||
        f.size > 12582912
      )
        return warn("Select JPG, PNG or WebP files up to 12 MiB each.");
    }
    warn("");
    select(chosen);
    busy(true);
  }
  function next() {
    rotate(0);
    crop(1);
    set(undefined);
    select(queue.slice(1));
    busy(queue.length > 1);
  }
  async function accept() {
    set(0);
    warn("");
    try {
      const img = await createImageBitmap(file);
      const side = Math.min(img.width, img.height) / zoom;
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = Math.min(1600, Math.floor(side));
      const ctx = canvas.getContext("2d")!;
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((angle * Math.PI) / 180);
      ctx.drawImage(
        img,
        (img.width - side) / 2,
        (img.height - side) / 2,
        side,
        side,
        -canvas.width / 2,
        -canvas.height / 2,
        canvas.width,
        canvas.height,
      );
      img.close();
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(Error())),
          "image/webp",
          0.88,
        ),
      );
      const result = await send(id, blob, set);
      onImage(result.id, result.src);
      change([...photos, { id: result.id, caption: "" }]);
      next();
    } catch (e) {
      warn(
        e instanceof Error && e.message
          ? e.message
          : "Could not process image.",
      );
      set(undefined);
    }
  }
  function move(i: number, to: number) {
    const list = photos.slice();
    [list[i], list[to]] = [list[to], list[i]];
    change(list);
  }
  return (
    <div className="stack">
      <p>
        {photos.length} of {limit} · JPG, PNG or WebP · 12 MiB per original
      </p>
      {!file && photos.length < limit && (
        <label
          className="dropzone"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            choose(e.dataTransfer.files);
          }}
        >
          <Upload />
          Drop photos here or choose files
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => choose(e.target.files)}
          />
        </label>
      )}
      {file && (
        <div className="stack">
          <div className="cropbox">
            {url && (
              <Image
                unoptimized
                src={url}
                width={320}
                height={320}
                alt="Crop preview"
                style={{
                  transform: "rotate(" + angle + "deg) scale(" + zoom + ")",
                }}
              />
            )}
          </div>
          <label>
            Crop and zoom
            <input
              type="range"
              min="1"
              max="3"
              step=".05"
              value={zoom}
              onChange={(e) => crop(+e.target.value)}
            />
          </label>
          <div className="row flex-wrap">
            <button
              type="button"
              aria-label="Rotate right"
              onClick={() => rotate(angle + 90)}
            >
              <RotateCw />
            </button>
            <button
              className="btn small"
              type="button"
              disabled={progress !== undefined}
              onClick={accept}
            >
              Upload photo
            </button>
            <button
              type="button"
              disabled={progress !== undefined}
              onClick={next}
            >
              Skip
            </button>
          </div>
          {progress !== undefined && <progress max={100} value={progress} />}
        </div>
      )}
      <p role="alert">{error}</p>
      {photos.map((photo, i) => (
        <div key={photo.id} className="photo-row">
          <Image
            src={images[photo.id]}
            unoptimized
            alt={"Photo " + (i + 1)}
            width={82}
            height={82}
          />
          <div>
            <input
              aria-label={"Caption " + (i + 1)}
              maxLength={300}
              placeholder="Add a caption"
              value={photo.caption}
              onChange={(e) =>
                change(
                  photos.map((item, j) =>
                    i === j ? { ...item, caption: e.target.value } : item,
                  ),
                )
              }
            />
            <div className="row">
              {i > 0 && (
                <button
                  type="button"
                  aria-label="Move up"
                  onClick={() => move(i, i - 1)}
                >
                  <ArrowUp />
                </button>
              )}
              {i < photos.length - 1 && (
                <button
                  type="button"
                  aria-label="Move down"
                  onClick={() => move(i, i + 1)}
                >
                  <ArrowDown />
                </button>
              )}
              <button
                type="button"
                aria-label="Delete photo"
                onClick={async () => {
                  try {
                    await api("delete-photo", { id: photo.id });
                    change(photos.filter((item) => item.id !== photo.id));
                  } catch (e) {
                    warn(explain(e));
                  }
                }}
              >
                <Trash2 />
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
