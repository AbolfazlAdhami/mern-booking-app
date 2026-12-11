import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Expand, X } from "lucide-react";

export default function HotelGallery({ photos, name }: { photos: string[]; name: string }) {
  const [index, setIndex] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const count = photos.length;
  const control = "grid size-11 shrink-0 place-items-center rounded-full border border-white/30 bg-ink/75 text-ivory shadow-sm hover:bg-ink disabled:cursor-default disabled:opacity-40";

  function go(destination: number) {
    const next = (destination + count) % count;
    setIndex(next);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.current?.scrollTo({ left: next * track.current.clientWidth, behavior: reduced || dialog.current?.open ? "instant" : "smooth" });
  }

  if (!count) return <div className="grid aspect-[16/7] place-items-center rounded-2xl border border-dashed border-border-strong bg-surface-secondary"><p className="font-display text-2xl text-text-secondary">A closer look is coming soon.</p></div>;

  return (
    <section aria-label={`${name} photo gallery`} className="space-y-4">
      <div className="relative overflow-hidden rounded-2xl bg-ink" onKeyDown={(event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); go(index + (event.key === "ArrowRight" ? 1 : -1)); }
      }}>
        <div ref={track} tabIndex={0} role="region" aria-roledescription="carousel" aria-label="Hotel photos. Use left and right arrow keys or swipe to browse." className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" onScroll={() => {
          if (track.current) setIndex(Math.min(count - 1, Math.round(track.current.scrollLeft / track.current.clientWidth)));
        }}>
          {photos.map((photo, position) => <div key={`${photo}-${position}`} role="group" aria-roledescription="slide" aria-label={`${position + 1} of ${count}`} className="relative aspect-[4/3] w-full shrink-0 snap-center sm:aspect-[16/8]">
            <img src={photo} alt={`${name}, property view ${position + 1}`} loading={position === 0 ? "eager" : "lazy"} className="size-full object-cover" />
          </div>)}
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-ink/75 to-transparent" />
        {count > 1 && <div className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-between px-3 sm:px-5">
          <button type="button" className={`${control} pointer-events-auto`} onClick={() => go(index - 1)} aria-label="Previous photo"><ArrowLeft size={20} /></button>
          <button type="button" className={`${control} pointer-events-auto`} onClick={() => go(index + 1)} aria-label="Next photo"><ArrowRight size={20} /></button>
        </div>}
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 sm:p-6">
          <div className="text-ivory"><p className="hidden font-label text-xs uppercase tracking-widest sm:block">Inside your next stay</p><p className="mt-1 text-sm" aria-live="polite" aria-atomic="true">Photo {index + 1} <span className="text-ivory/70">of {count}</span></p></div>
          <button type="button" onClick={() => dialog.current?.showModal()} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/40 bg-ink/75 px-4 text-sm font-semibold text-ivory hover:bg-ink"><Expand size={16} /> View full size</button>
        </div>
      </div>
      {count > 1 && <div className="flex gap-3 overflow-x-auto pb-2" aria-label="Choose a photo">
        {photos.map((photo, position) => <button key={`${photo}-${position}`} type="button" onClick={() => go(position)} aria-label={`Show photo ${position + 1}`} aria-pressed={index === position} className={`relative w-20 shrink-0 overflow-hidden rounded-lg border-2 transition-opacity sm:w-28 ${index === position ? "border-primary opacity-100" : "border-transparent opacity-60 hover:opacity-100"}`}><img src={photo} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" /></button>)}
      </div>}
      <dialog ref={dialog} aria-label={`${name} full size photos`} className="fixed inset-0 m-auto h-[100dvh] max-h-none w-screen max-w-none bg-ink p-4 text-ivory backdrop:bg-ink/90 sm:p-8" onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }} onKeyDown={(event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); go(index + (event.key === "ArrowRight" ? 1 : -1)); }
      }}>
        <div className="flex items-center justify-between gap-4"><div><p className="font-display text-xl">{name}</p><p className="mt-1 text-sm text-ivory/70" aria-live="polite">{index + 1} / {count}</p></div><button autoFocus type="button" className={control} onClick={() => dialog.current?.close()} aria-label="Close gallery"><X size={20} /></button></div>
        <div className="flex h-[calc(100%_-_5rem)] items-center justify-center gap-2 sm:gap-6">
          {count > 1 && <button type="button" className={control} onClick={() => go(index - 1)} aria-label="Previous full size photo"><ArrowLeft size={20} /></button>}
          <img src={photos[index]} alt={`${name}, property view ${index + 1}`} className="min-w-0 flex-1 max-h-[80dvh] object-contain" />
          {count > 1 && <button type="button" className={control} onClick={() => go(index + 1)} aria-label="Next full size photo"><ArrowRight size={20} /></button>}
        </div>
      </dialog>
    </section>
  );
}
