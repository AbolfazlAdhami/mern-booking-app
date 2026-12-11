import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { ArrowLeft, Check, Mail } from "lucide-react";
import AuthShell from "@/components/AuthShell";
import PasswordField from "@/components/PasswordField";
import QueryError from "@/components/QueryError";
import { api, useForgotPasswordMutation, useResetPasswordMutation } from "@/store/api";
import { fieldClass, primaryClass, secondaryClass } from "@/utils/stays";

export default function PasswordRecovery({ mode }: { mode: "forgot" | "reset" }) {
  const [forgot, request] = useForgotPasswordMutation();
  const [reset, recovery] = useResetPasswordMutation();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const token = new URLSearchParams(location.hash.slice(1)).get("token") || "";
  const validToken = /^[a-f0-9]{64}$/.test(token);
  const resetting = mode === "reset";
  return <AuthShell imageSrc="/signin.jpg" imageAlt="A coastal town overlooking the sea" pageIndex="Account recovery" eyebrow="A fresh start" headline={<>Back to<br />your <em className="italic text-saffron">journey.</em></>} intro="A little help getting back to your plans, favourite places, and future stays." quote="Every journey begins with a way back." quoteSource="MernBooking · Member care">
    <div className="space-y-6">
      <Link to="/sign-in" className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"><ArrowLeft size={15} /> Back to sign in</Link>
      <div><p className="font-label text-xs uppercase tracking-widest text-accent">Account access</p><h2 className="mt-3 font-display text-4xl tracking-tight">{resetting ? "Choose a new password." : "Forgot your password?"}</h2><p className="mt-4 text-sm leading-6 text-text-secondary">{resetting ? "Choose a new password to get back into your account. Your other sessions will be signed out." : "Enter the email you use for your account. We’ll send you a link to choose a new password."}</p></div>
      {!resetting && (request.isSuccess ? <div className="space-y-4 rounded-xl border border-success/30 bg-success/5 p-5"><Mail size={24} className="text-success" /><h3 className="font-display text-2xl">Check your inbox.</h3><p role="status" className="text-sm leading-6 text-text-secondary">{request.data.message}</p><p className="text-xs text-text-secondary">The link expires in 30 minutes. Please allow a minute before requesting another.</p><button type="button" className={secondaryClass} onClick={() => request.reset()}>Try another email</button></div> : <form className="space-y-5" onSubmit={async (event) => { event.preventDefault(); await forgot({ email: email.trim().toLowerCase() }); }}>
        <label className="block space-y-2 text-sm font-medium">Email address<input name="email" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className={`${fieldClass} min-h-12`} disabled={request.isLoading} /></label>
        {request.error && <QueryError message={request.error.message || "Could not request a reset link."} />}
        <button type="submit" disabled={request.isLoading} className={`${primaryClass} min-h-12 w-full`}>{request.isLoading ? "Requesting link…" : "Send reset link"}</button>
      </form>)}
      {resetting && recovery.isSuccess && <div className="space-y-4 rounded-xl border border-success/30 bg-success/5 p-5"><Check size={24} className="text-success" /><p role="status">Your password has been reset.</p><Link to="/sign-in" className={primaryClass}>Sign in with new password</Link></div>}
      {resetting && !recovery.isSuccess && (!validToken ? <div className="space-y-4"><QueryError message="This link is incomplete or invalid. Request a new reset email." /><Link to="/forgot-password" className={primaryClass}>Request a new link</Link></div> : <form className="space-y-5" onSubmit={async (event) => {
        event.preventDefault(); setError("");
        const form = event.currentTarget;
        const data = new FormData(form);
        const newPassword = String(data.get("newPassword"));
        const confirmPassword = String(data.get("confirmPassword"));
        if (newPassword !== confirmPassword) { setError("Your passwords do not match."); return; }
        const response = await reset({ token, newPassword, confirmPassword });
        if (response.data) { form.reset(); dispatch(api.util.resetApiState()); navigate("/sign-in", { replace: true, state: { accountMessage: response.data.message } }); }
      }}>
        <fieldset disabled={recovery.isLoading} className="space-y-4"><PasswordField id="reset-new-password" name="newPassword" label="New password" autoComplete="new-password" required minLength={8} /><PasswordField id="reset-confirm-password" name="confirmPassword" label="Confirm new password" autoComplete="new-password" required minLength={8} /></fieldset>
        <p className="text-xs text-text-secondary">Use at least 8 characters. Passwords support up to 72 UTF-8 bytes.</p>
        {(error || recovery.error) && <QueryError message={error || recovery.error?.message || "Could not reset your password."} />}
        <button type="submit" disabled={recovery.isLoading} className={`${primaryClass} min-h-12 w-full`}>{recovery.isLoading ? "Resetting password…" : "Save new password"}</button>
        <Link to="/forgot-password" className="inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:underline">Link expired? Request a new one</Link>
      </form>)}
    </div>
  </AuthShell>;
}
