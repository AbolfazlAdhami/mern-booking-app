import { skipToken } from "@reduxjs/toolkit/query";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useState } from "react";
import HotelPhotoEditor, { type PhotoDraft } from "@/components/HotelPhotoEditor";
import QueryError from "@/components/QueryError";
import { useAddMyHotelMutation, useGetMyHotelByIdQuery, useUpdateMyHotelMutation } from "@/store/api";
import { fieldClass, primaryClass } from "@/utils/stays";

export default function EditHotel() {
  const { hotelId } = useParams();
  return <HotelEditor key={hotelId ?? "new"} />;
}

function HotelEditor() {
  const { hotelId } = useParams();
  const navigate = useNavigate();
  const hotelQuery = useGetMyHotelByIdQuery(hotelId ?? skipToken);
  const [add, creation] = useAddMyHotelMutation();
  const [update, editing] = useUpdateMyHotelMutation();
  const [formError, setFormError] = useState("");
  const hotel = hotelQuery.currentData;
  const [photoDraft, setPhotoDraft] = useState<PhotoDraft[]>();
  const [photoBaseline, setPhotoBaseline] = useState<string[]>();
  const photos = photoDraft ?? (hotel?.imageUrls ?? []).map((url) => ({ id: url, source: url }));
  const saving = creation.isLoading || editing.isLoading;

  if (hotelId && hotelQuery.isLoading) return <p role="status">Loading your hotel…</p>;
  if (hotelId && (hotelQuery.isError || !hotel)) return <QueryError message={hotelQuery.error?.message ?? "Hotel not found."} retry={hotelQuery.refetch} />;

  async function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    if (saving) return;
    const data = new FormData(event.currentTarget);
    let uploadIndex = 0;
    const photoOrder = photos.map((photo) => {
      if (typeof photo.source === "string") return photo.source;
      data.append("imageFiles", photo.source);
      return `new:${uploadIndex++}`;
    });
    if (hotelId) {
      data.set("photoOrder", JSON.stringify(photoOrder));
      data.set("originalPhotoUrls", JSON.stringify(photoBaseline ?? hotel?.imageUrls ?? []));
    }
    for (const field of ["name", "city", "country", "type", "description"]) {
      const value = String(data.get(field)).trim();
      if (!value) {
        setFormError("Fill in the hotel name, location, property type, and description.");
        return;
      }
      data.set(field, value);
    }
    const facilities = String(data.get("facilities")).split(",").map((value) => value.trim()).filter(Boolean);
    if (!facilities.length) {
      setFormError("Enter at least one amenity.");
      return;
    }
    data.set("facilities", JSON.stringify([...new Set(facilities)]));
    for (const [field, count, size] of [["imageFiles", 6, 5], ["videoFiles", 3, 50]] as const) {
      const files = data.getAll(field).filter((file): file is File => file instanceof File && Boolean(file.name));
      if (files.length > count || files.some((file) => file.size > size * 1024 * 1024)) {
        setFormError(`Choose up to ${count} ${field === "imageFiles" ? "images" : "videos"} of at most ${size} MB each.`);
        return;
      }
      data.delete(field);
      for (const file of files) data.append(field, file);
    }
    const result = hotelId ? await update({ hotelId, data }) : await add(data);
    if (result.data) navigate("/my-hotels", {
      replace: true,
      state: { saved: hotelId ? "Hotel updated." : "Hotel submitted for review." },
    });
  }

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <Link to="/my-hotels" className="text-sm font-semibold text-primary underline">Back to My Hotels</Link>
      <h1 className="font-display text-5xl tracking-tight">{hotelId ? "Edit hotel" : "Add a hotel"}</h1>
      <form onSubmit={submit} className="space-y-5 rounded-xl border border-border bg-surface p-5 sm:p-7">
        <fieldset disabled={saving} className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1">Hotel name<input name="name" required defaultValue={hotel?.name} className={fieldClass} /></label>
          <label className="space-y-1">Property type<input name="type" required defaultValue={hotel?.type} className={fieldClass} /></label>
          <label className="space-y-1">City<input name="city" required defaultValue={hotel?.city} className={fieldClass} /></label>
          <label className="space-y-1">Country<input name="country" required defaultValue={hotel?.country} className={fieldClass} /></label>
          <label className="space-y-1 sm:col-span-2">Description<textarea name="description" rows={4} required defaultValue={hotel?.description} className={fieldClass} /></label>
          {hotelId && <p className="sm:col-span-2 text-sm text-text-secondary">Manage room types, rates and blocked dates in <Link className="font-semibold text-primary underline" to={`/my-hotels/${hotelId}/inventory`}>Inventory & rates</Link>.</p>}
          <label className="space-y-1">Price per night (USD)<input name="pricePerNight" disabled={Boolean(hotel?.roomTypes?.length)} type="number" min="0" step="0.01" required defaultValue={hotel?.pricePerNight} className={fieldClass} /></label>
          <label className="space-y-1">Star rating<input name="starRating" type="number" min="1" max="5" required defaultValue={hotel?.starRating} className={fieldClass} /></label>
          <label className="space-y-1">Rooms available per night<input name="roomCount" disabled={Boolean(hotel?.roomTypes?.length)} type="number" min="1" max="10000" required defaultValue={hotel?.roomCount ?? 1} className={fieldClass} /></label>
          <label className="space-y-1">Adult capacity<input name="adultCount" disabled={Boolean(hotel?.roomTypes?.length)} type="number" min="1" required defaultValue={hotel?.adultCount ?? 1} className={fieldClass} /></label>
          <label className="space-y-1">Child capacity<input name="childCount" disabled={Boolean(hotel?.roomTypes?.length)} type="number" min="0" required defaultValue={hotel?.childCount ?? 0} className={fieldClass} /></label>
          <label className="space-y-1 sm:col-span-2">Amenities (comma separated)<input name="facilities" required defaultValue={hotel?.facilities.join(", ")} className={fieldClass} placeholder="WiFi, Parking" /></label>
          <label className="space-y-1">Videos<input name="videoFiles" type="file" multiple accept="video/mp4,video/webm,video/quicktime,video/ogg" className={fieldClass} /></label>
        </fieldset>
        <HotelPhotoEditor key={hotelId ?? "new"} photos={photos} onChange={(next) => { setPhotoDraft(next); setPhotoBaseline((current) => current ?? hotel?.imageUrls ?? []); }} disabled={saving} />
        {photoDraft && <button type="button" disabled={saving} className="text-sm font-semibold text-primary underline" onClick={() => { setPhotoDraft(undefined); setPhotoBaseline(undefined); }}>Reset photo changes</button>}
        {hotelId && <p className="text-sm text-text-secondary">New videos are added to the existing collection.</p>}
        {hotel?.status === "rejected" && <p className="rounded-lg bg-accent/10 p-4 text-sm text-text-secondary">Review feedback: {hotel.rejectionReason || "Update your listing before requesting another review."} Save your changes, then choose Resubmit for review in My Hotels.</p>}
        {(formError || creation.error || editing.error) && <QueryError message={formError || creation.error?.message || editing.error?.message || "Could not save your hotel."} />}
        <button type="submit" className={primaryClass} disabled={saving}>{saving ? "Saving…" : hotelId ? "Save changes" : "Submit hotel"}</button>
      </form>
    </section>
  );
}
