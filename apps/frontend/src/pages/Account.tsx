import { useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { LockKeyhole, UserRound } from "lucide-react";
import { api, useChangePasswordMutation, useGetCurrentUserQuery, useRemoveAvatarMutation, useUpdateProfileMutation, useUploadAvatarMutation } from "@/store/api";
import QueryError from "@/components/QueryError";
import PasswordField from "@/components/PasswordField";
import { fieldClass, primaryClass, secondaryClass } from "@/utils/stays";
import type { UserType } from "@/types";

function ProfileForm({ user, onSaved }: { user: Omit<UserType, "password">; onSaved: () => void }) {
  const [update, result] = useUpdateProfileMutation();
  const [email, setEmail] = useState(user.email);
  const password = useRef<HTMLInputElement>(null);
  const changingEmail = email.trim().toLowerCase() !== user.email.toLowerCase();
  return <form className="space-y-5" onSubmit={async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const response = await update({ firstName: String(fields.get("firstName")).trim(), lastName: String(fields.get("lastName")).trim(), email: email.trim().toLowerCase(), ...(changingEmail && { currentPassword: String(fields.get("currentPassword")) }) });
    if (response.data) { onSaved(); result.reset(); if (password.current) password.current.value = ""; }
  }}>
    <fieldset disabled={result.isLoading} className="grid gap-4 sm:grid-cols-2">
      <label className="space-y-2 text-sm font-medium">First name<input name="firstName" defaultValue={user.firstName} autoComplete="given-name" required maxLength={100} className={`${fieldClass} min-h-12`} /></label>
      <label className="space-y-2 text-sm font-medium">Last name<input name="lastName" defaultValue={user.lastName} autoComplete="family-name" required maxLength={100} className={`${fieldClass} min-h-12`} /></label>
      <label className="space-y-2 text-sm font-medium sm:col-span-2">Email address<input name="email" value={email} onChange={(event) => setEmail(event.target.value)} type="email" autoComplete="email" required maxLength={254} className={`${fieldClass} min-h-12`} /></label>
      {changingEmail && <label className="space-y-2 text-sm font-medium sm:col-span-2">Confirm your current password<input ref={password} name="currentPassword" type="password" autoComplete="current-password" required className={`${fieldClass} min-h-12`} /><span className="block text-xs font-normal text-text-secondary">Required when changing your sign-in email. Your other sessions will be signed out.</span></label>}
    </fieldset>
    {result.error && <QueryError message={result.error.message || "Could not save your profile."} />}
    <button className={`${primaryClass} min-h-12`} type="submit" disabled={result.isLoading}>{result.isLoading ? "Saving…" : "Save profile"}</button>
  </form>;
}

export default function Account() {
  const user = useGetCurrentUserQuery();
  const [changePassword, passwordResult] = useChangePasswordMutation();
  const [upload, uploadResult] = useUploadAvatarMutation();
  const [remove, removeResult] = useRemoveAvatarMutation();
  const [notice, setNotice] = useState("");
  const [formError, setFormError] = useState("");
  const [avatarError, setAvatarError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  if (user.isLoading) return <p role="status">Loading your account…</p>;
  if (!user.data) return <QueryError message="Could not load your profile." retry={user.refetch} />;
  const person = user.data;
  const avatarBusy = uploadResult.isLoading || removeResult.isLoading;
  return <div className="mx-auto max-w-5xl space-y-7 pb-10">
    <header className="border-b border-border pb-6"><p className="font-label text-xs uppercase tracking-widest text-accent">Make yourself at home</p><h1 className="mt-2 font-display text-4xl sm:text-5xl">Your account.</h1><p className="mt-3 text-text-secondary">Keep your details current and your next stay within reach.</p></header>
    {notice && <p role="status" className="rounded-xl border border-success/30 bg-success/5 p-4 text-success">{notice}</p>}
    <div className="grid items-start gap-6 md:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="space-y-4 rounded-2xl border border-border bg-surface p-6 text-center md:sticky md:top-6">
        <div className="mx-auto grid size-24 place-items-center overflow-hidden rounded-full bg-primary/10 font-display text-3xl text-primary">{person.avatar ? <img src={person.avatar} alt="Your profile" className="size-full object-cover" /> : `${person.firstName[0]}${person.lastName[0]}`}</div>
        <h2 className="font-display text-2xl">{person.firstName} {person.lastName}</h2><p className="break-all text-xs text-text-secondary">{person.email}</p>
        <input ref={input} type="file" accept="image/jpeg,image/png" className="hidden" aria-label="Choose profile photo" onChange={async (event) => { const file = event.target.files?.[0]; event.target.value = ""; if (!file) return; setAvatarError(""); if (file.size > 2 * 1024 * 1024 || !["image/jpeg", "image/png"].includes(file.type)) { setAvatarError("Choose a JPEG or PNG of at most 2 MB."); return; } const response = await upload(file); if (response.data) setNotice("Profile photo updated."); }} />
        <button type="button" className={`${secondaryClass} w-full text-sm`} disabled={avatarBusy} onClick={() => input.current?.click()}>{avatarBusy ? "Updating photo…" : "Change photo"}</button>
        {person.avatar && <button type="button" className="text-sm font-semibold text-text-secondary underline" disabled={avatarBusy} onClick={async () => { const response = await remove(); if (response.data) setNotice("Profile photo removed."); }}>Remove photo</button>}
        <p className="text-xs text-text-secondary">JPEG or PNG · Up to 2 MB</p>
        {(avatarError || uploadResult.error || removeResult.error) && <QueryError message={avatarError || uploadResult.error?.message || removeResult.error?.message || "Could not update photo."} />}
      </aside>
      <div className="space-y-6">
        <section className="space-y-5 rounded-2xl border border-border bg-surface p-5 sm:p-7"><div className="flex items-center gap-3"><UserRound size={20} className="text-accent" /><h2 className="font-display text-2xl">Personal details</h2></div><p className="text-sm text-text-secondary">These details fill your guest profile. Existing reservations keep their original guest information.</p><ProfileForm user={person} onSaved={() => setNotice("Your profile has been updated.")} /></section>
        <section className="space-y-5 rounded-2xl border border-border bg-surface p-5 sm:p-7"><div className="flex items-center gap-3"><LockKeyhole size={20} className="text-accent" /><h2 className="font-display text-2xl">Change password</h2></div><p className="text-sm text-text-secondary">Use at least 8 characters. After saving, sign in again on each device.</p>
          <form className="space-y-4" onSubmit={async (event) => { event.preventDefault(); setFormError(""); const data = new FormData(event.currentTarget); const currentPassword = String(data.get("currentPassword")); const newPassword = String(data.get("newPassword")); const confirmPassword = String(data.get("confirmPassword")); if (newPassword !== confirmPassword) { setFormError("Your new passwords do not match."); return; } const response = await changePassword({ currentPassword, newPassword, confirmPassword }); if (response.data) { dispatch(api.util.resetApiState()); navigate("/sign-in", { replace: true, state: { accountMessage: response.data.message } }); } }}>
            <fieldset disabled={passwordResult.isLoading} className="space-y-4"><PasswordField id="account-current-password" name="currentPassword" label="Current password" required autoComplete="current-password" /><PasswordField id="account-new-password" name="newPassword" label="New password" required minLength={8} autoComplete="new-password" /><PasswordField id="account-confirm-password" name="confirmPassword" label="Confirm new password" required minLength={8} autoComplete="new-password" /></fieldset>
            {(formError || passwordResult.error) && <QueryError message={formError || passwordResult.error?.message || "Could not change your password."} />}
            <button type="submit" disabled={passwordResult.isLoading} className={`${primaryClass} min-h-12`}>{passwordResult.isLoading ? "Updating password…" : "Update password"}</button>
          </form>
        </section>
      </div>
    </div>
  </div>;
}
