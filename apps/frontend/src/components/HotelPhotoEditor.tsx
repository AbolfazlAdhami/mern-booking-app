import { useEffect, useState } from "react";
import { secondaryClass } from "@/utils/stays";

export type PhotoDraft = { id: string; source: string | File };

function PhotoPreview({ source, position }: { source: string | File; position: number }) {
  const [preview, setPreview] = useState("");
  useEffect(() => {
    if (typeof source === "string") return;
    const url = URL.createObjectURL(source);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [source]);
  return <img src={typeof source === "string" ? source : preview || undefined} alt={`Hotel photo ${position}`} className="aspect-[4/3] w-full object-cover" />;
}

export default function HotelPhotoEditor({ photos, onChange, disabled }: { photos: PhotoDraft[]; onChange: (photos: PhotoDraft[]) => void; disabled: boolean }) {
  const [error, setError] = useState("");
  function move(index: number, destination: number) {
    const ordered = [...photos];
    const [photo] = ordered.splice(index, 1);
    ordered.splice(destination, 0, photo);
    onChange(ordered);
  }
  return (
    <fieldset disabled={disabled} className="space-y-4 border-t border-border pt-5">
      <legend className="pt-5 font-display text-2xl">Photo collection</legend>
      <p className="text-sm text-text-secondary">The first photo is your cover. Move photos into order or remove them; changes take effect when you save.</p>
      {photos.length === 0 && <p className="rounded-xl border border-dashed border-border-strong p-6 text-center text-sm text-text-secondary">No photos selected. Add a few views of your property.</p>}
      <ol className="grid gap-4 sm:grid-cols-2">
        {photos.map((photo, index) => <li key={photo.id} className="overflow-hidden rounded-xl border border-border bg-canvas">
          <div className="relative"><PhotoPreview source={photo.source} position={index + 1} /><span className="absolute left-3 top-3 rounded-full bg-ink/85 px-3 py-1 text-xs font-semibold text-ivory">{index === 0 ? "Cover photo" : `Photo ${index + 1}`}</span></div>
          <div className="flex flex-wrap gap-2 p-3">
            <button type="button" className={secondaryClass} disabled={index === 0} onClick={() => move(index, index - 1)} aria-label={`Move photo ${index + 1} earlier`}>←</button>
            <button type="button" className={secondaryClass} disabled={index === photos.length - 1} onClick={() => move(index, index + 1)} aria-label={`Move photo ${index + 1} later`}>→</button>
            {index > 0 && <button type="button" className={`${secondaryClass} text-xs`} onClick={() => move(index, 0)}>Make cover</button>}
            <button type="button" className="ml-auto px-2 text-sm font-semibold text-error hover:underline" onClick={() => onChange(photos.filter((_, position) => position !== index))} aria-label={`Remove photo ${index + 1}`}>Remove</button>
          </div>
        </li>)}
      </ol>
      <label className="block rounded-xl border border-dashed border-border-strong p-4 text-sm font-semibold">Add photos <span className="font-normal text-text-secondary">· Up to 6 new images, 5 MB each</span>
        <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif,image/avif" className="mt-3 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-surface-secondary file:px-3 file:py-2 file:text-text-primary" onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = "";
          if (photos.filter((photo) => typeof photo.source !== "string").length + files.length > 6 || files.some((file) => file.size > 5 * 1024 * 1024)) {
            setError("Choose up to 6 new images of at most 5 MB each.");
            return;
          }
          setError("");
          onChange([...photos, ...files.map((file) => ({ id: crypto.randomUUID(), source: file }))]);
        }} />
      </label>
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
    </fieldset>
  );
}
