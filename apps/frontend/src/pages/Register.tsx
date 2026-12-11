import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useDispatch } from "react-redux";
import { ArrowUpRight, Eye, EyeOff, Loader2 } from "lucide-react";

import AuthShell from "@/components/AuthShell";
import { api, useRegisterMutation } from "@/store/api";
import { useAppContext } from "@/contexts/AppContext";
import type { RegisterFormData } from "@/types";

const labelClass = "font-label text-[9px] uppercase tracking-[0.22em] text-text-secondary";
const inputClass =
  "w-full rounded-none border-0 border-b border-border-strong bg-transparent px-0 py-3 text-[15px] text-text-primary placeholder:text-text-secondary focus:border-accent focus:outline-none focus:ring-0";
const errorClass = "mt-2 font-label text-[8px] uppercase tracking-[0.16em] text-error";

const Register = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const location = useLocation();
  const { showToast } = useAppContext();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormData>();

  const password = watch("password") ?? "";
  const confirmPassword = watch("confirmPassword") ?? "";
  const passwordIsLongEnough = password.length >= 8;
  const passwordsMatch = confirmPassword.length > 0 && confirmPassword === password;

  const [registerUser, { isLoading, error }] = useRegisterMutation();

  const onSubmit = handleSubmit(async ({ firstName, lastName, email, password }) => {
    const result = await registerUser({ firstName, lastName, email, password });
    if (result.error) return;

    dispatch(api.util.resetApiState());
    dispatch(api.util.upsertQueryEntries([{ endpointName: "validateToken", arg: undefined, value: { userId: result.data.userId } }]));

    showToast({ message: "Your account is ready. Welcome in.", type: "SUCCESS" });
    const from = location.state?.from;
    navigate(from ? { pathname: from.pathname, search: from.search } : "/", { replace: true });
  });
  const errorMessage = error?.message;

  return (
    <AuthShell
      imageSrc="/register.jpg"
      imageAlt="A quiet emerald lake framed by a dense forest"
      imagePosition="center 45%"
      pageIndex="02 / 02"
      eyebrow="New guest"
      headline={
        <>
          Begin
          <br />
          somewhere <em className="italic text-saffron">new.</em>
        </>
      }
      intro="Create an account to save the places that catch your eye, keep every booking in one place, and travel a little lighter."
      quote="Collect places, not things."
      quoteSource="The slow travel almanac — entry 12"
    >
      <div className="auth-rise auth-delay-2">
        <p className="font-label text-[9px] uppercase tracking-[0.3em] text-accent">
          First visit
        </p>
        <h2 className="mt-3 font-display text-[clamp(2.4rem,4vw,3.5rem)] font-light leading-[0.94] tracking-[-0.045em]">
          Make yourself
          <br />
          at home.
        </h2>
        <p className="mt-4 max-w-[36ch] text-[13.5px] leading-6 text-text-secondary">
          A few details, then the good part: finding somewhere worth waking up in.
        </p>
      </div>

      <form className="auth-rise auth-delay-3 mt-8 space-y-5" onSubmit={onSubmit} noValidate>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="register-first-name">
              First name
            </label>
            <input
              id="register-first-name"
              autoComplete="given-name"
              placeholder="Ada"
              className={inputClass}
              aria-invalid={Boolean(errors.firstName)}
              {...register("firstName", {
                required: "Enter your first name",
                minLength: { value: 2, message: "At least 2 characters" },
              })}
            />
            {errors.firstName && <p className={errorClass}>{errors.firstName.message}</p>}
          </div>

          <div>
            <label className={labelClass} htmlFor="register-last-name">
              Last name
            </label>
            <input
              id="register-last-name"
              autoComplete="family-name"
              placeholder="Lovelace"
              className={inputClass}
              aria-invalid={Boolean(errors.lastName)}
              {...register("lastName", {
                required: "Enter your last name",
                minLength: { value: 2, message: "At least 2 characters" },
              })}
            />
            {errors.lastName && <p className={errorClass}>{errors.lastName.message}</p>}
          </div>
        </div>

        <div>
          <label className={labelClass} htmlFor="register-email">
            Email address
          </label>
          <input
            id="register-email"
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
          <label className={labelClass} htmlFor="register-password">
            Password
          </label>
          <div className="relative">
            <input
              id="register-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              className={`${inputClass} pr-10`}
              aria-invalid={Boolean(errors.password)}
              {...register("password", {
                required: "Choose a password",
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
              aria-label={showPassword ? "Hide passwords" : "Show passwords"}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <div className="mt-2 flex items-center gap-2" aria-live="polite">
            <span
              className={`h-px flex-1 transition-colors duration-300 ${
                passwordIsLongEnough ? "bg-success" : "bg-text-primary/15"
              }`}
            />
            <span
              className={`font-label text-[8px] uppercase tracking-[0.16em] transition-colors duration-300 ${
                passwordIsLongEnough ? "text-success" : "text-text-secondary"
              }`}
            >
              8+ characters
            </span>
          </div>
          {errors.password && <p className={errorClass}>{errors.password.message}</p>}
        </div>

        <div>
          <label className={labelClass} htmlFor="register-confirm-password">
            Confirm password
          </label>
          <input
            id="register-confirm-password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Repeat your password"
            className={inputClass}
            aria-invalid={Boolean(errors.confirmPassword)}
            {...register("confirmPassword", {
              required: "Confirm your password",
              validate: (value) => value === watch("password") || "Passwords do not match",
            })}
          />
          <div className="mt-2 min-h-3" aria-live="polite">
            {confirmPassword.length > 0 && !errors.confirmPassword && (
              <p
                className={`font-label text-[8px] uppercase tracking-[0.16em] ${
                  passwordsMatch ? "text-success" : "text-accent"
                }`}
              >
                {passwordsMatch ? "Passwords match" : "Passwords do not match"}
              </p>
            )}
            {errors.confirmPassword && <p className={errorClass}>{errors.confirmPassword.message}</p>}
          </div>
        </div>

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
            {isLoading ? "Preparing your welcome" : "Create my account"}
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

      <div className="auth-rise auth-delay-4 mt-7 flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[12px] text-text-secondary">Already have an account?</p>
        <Link
          to="/sign-in"
          state={location.state}
          className="group inline-flex items-center gap-2 font-label text-[9px] uppercase tracking-[0.22em] text-accent transition hover:text-text-primary"
        >
          Sign in instead
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </Link>
      </div>
    </AuthShell>
  );
};

export default Register;
