import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useDispatch } from "react-redux";
import { ArrowUpRight, Eye, EyeOff, Loader2 } from "lucide-react";

import AuthShell from "@/components/AuthShell";
import { api, useLoginMutation } from "@/store/api";
import { useAppContext } from "@/contexts/AppContext";
import type { SignInFormData } from "@/types";

const labelClass = "font-label text-[9px] uppercase tracking-[0.22em] text-text-secondary";
const inputClass =
  "w-full rounded-none border-0 border-b border-border-strong bg-transparent px-0 py-3 text-[15px] text-text-primary placeholder:text-text-secondary focus:border-accent focus:outline-none focus:ring-0";
const errorClass = "mt-2 font-label text-[8px] uppercase tracking-[0.16em] text-error";

const SignIn = () => {
  const { showToast } = useAppContext();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    formState: { errors },
    handleSubmit,
  } = useForm<SignInFormData>();

  const [login, { isLoading, error }] = useLoginMutation();

  const onSubmit = handleSubmit(async (data) => {
    const result = await login(data);
    if (result.error) return;

    dispatch(api.util.resetApiState());
    dispatch(api.util.upsertQueryEntries([{ endpointName: "validateToken", arg: undefined, value: { userId: result.data.userId } }]));

    showToast({ message: "Welcome back — you're signed in.", type: "SUCCESS" });
    const from = location.state?.from;
    navigate(from ? { pathname: from.pathname, search: from.search } : "/", { replace: true });
  });
  const errorMessage = error?.message;

  return (
    <AuthShell
      imageSrc="/signin.jpg"
      imageAlt="A sunlit coastal town rising above the beach in Positano"
      imagePosition="center 58%"
      pageIndex="01 / 02"
      eyebrow="Member access"
      headline={
        <>
          Good to see
          <br />
          you <em className="italic text-saffron">again.</em>
        </>
      }
      intro="Your saved stays, upcoming trips, and favourite corners of the world are exactly where you left them."
      quote="The best rooms are the ones you don't want to leave."
      quoteSource="Notes from the road — vol. 04"
    >
      <div className="auth-rise auth-delay-2">
        <p className="font-label text-[9px] uppercase tracking-[0.3em] text-accent">
          Returning guest
        </p>
        <h2 className="mt-3 font-display text-[clamp(2.4rem,4vw,3.5rem)] font-light leading-[0.94] tracking-[-0.045em]">
          Welcome back.
        </h2>
        <p className="mt-4 max-w-[34ch] text-[13.5px] leading-6 text-text-secondary">
          Sign in to pick up where you left off. Your next stay is already waiting.
        </p>
      </div>

      {location.state?.accountMessage && <p role="status" className="mt-5 rounded-lg border border-success/30 bg-success/5 p-3 text-sm text-success">{location.state.accountMessage}</p>}
      <form className="auth-rise auth-delay-3 mt-9 space-y-6" onSubmit={onSubmit} noValidate>
        <div>
          <label className={labelClass} htmlFor="signin-email">
            Email address
          </label>
          <input
            id="signin-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            className={inputClass}
            aria-invalid={Boolean(errors.email)}
            {...register("email", {
              required: "Enter your email address",
              pattern: {
                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                message: "Enter a valid email address",
              },
            })}
          />
          {errors.email && <p className={errorClass}>{errors.email.message}</p>}
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-4">
            <label className={labelClass} htmlFor="signin-password">
              Password
            </label>
            <span className="font-label text-[8px] uppercase tracking-[0.16em] text-text-secondary">
              24-hour session
            </span>
          </div>
          <div className="relative">
            <input
              id="signin-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="••••••••"
              className={`${inputClass} pr-10`}
              aria-invalid={Boolean(errors.password)}
              {...register("password", {
                required: "Enter your password",
                minLength: {
                  value: 8,
                  message: "Password must be at least 8 characters",
                },
              })}
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              className="absolute inset-y-0 right-0 flex w-9 items-center justify-end text-text-secondary transition hover:text-text-primary"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && <p className={errorClass}>{errors.password.message}</p>}
        </div>

        <Link to="/forgot-password" className="inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:underline">Forgot password?</Link>

        <div aria-live="polite">
          {errorMessage && (
            <div className="flex items-start gap-3 border-l-2 border-error bg-error/[0.06] px-3 py-3">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-error" />
              <p className="font-label text-[9px] uppercase leading-5 tracking-[0.14em] text-error">
                {errorMessage}
              </p>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="group flex w-full items-center justify-between bg-primary px-5 py-4 text-on-primary transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span className="font-label text-[10px] uppercase tracking-[0.24em]">
            {isLoading ? "Signing you in" : "Enter your account"}
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-on-primary/10 transition duration-300 group-hover:translate-x-1 group-hover:bg-saffron group-hover:text-ink">
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowUpRight className="h-4 w-4" />
            )}
          </span>
        </button>
      </form>

      <div className="auth-rise auth-delay-4 mt-8 flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[12px] text-text-secondary">New to MernBooking?</p>
        <Link
          to="/register"
          state={location.state}
          className="group inline-flex items-center gap-2 font-label text-[9px] uppercase tracking-[0.22em] text-accent transition hover:text-text-primary"
        >
          Create an account
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </Link>
      </div>
    </AuthShell>
  );
};

export default SignIn;
