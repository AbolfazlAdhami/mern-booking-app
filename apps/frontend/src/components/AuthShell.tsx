import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, LockKeyhole } from "lucide-react";

type AuthShellProps = {
  imageSrc: string;
  imageAlt: string;
  imagePosition?: string;
  pageIndex: string;
  eyebrow: string;
  headline: ReactNode;
  intro: string;
  quote: string;
  quoteSource: string;
  children: ReactNode;
};

const AuthShell = ({
  imageSrc,
  imageAlt,
  imagePosition = "center",
  pageIndex,
  eyebrow,
  headline,
  intro,
  quote,
  quoteSource,
  children,
}: AuthShellProps) => {
  return (
    <main className="min-h-screen bg-canvas font-body text-text-primary lg:grid lg:grid-cols-[1.12fr_0.88fr]">
      <section className="auth-photo relative isolate min-h-[46vh] overflow-hidden bg-moss lg:min-h-screen">
        <img
          src={imageSrc}
          alt={imageAlt}
          className="absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition: imagePosition }}
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(13,29,22,0.58)_0%,rgba(13,29,22,0.3)_36%,rgba(13,29,22,0.84)_100%)]" />
        <div className="absolute inset-0 hidden bg-[linear-gradient(90deg,rgba(13,29,22,0.56)_0%,rgba(13,29,22,0.28)_42%,rgba(13,29,22,0.04)_76%,transparent_100%)] lg:block" />
        <div className="absolute inset-x-0 top-0 h-40 bg-[linear-gradient(180deg,rgba(13,29,22,0.5),transparent)]" />

        <div className="relative z-[2] flex min-h-[46vh] flex-col justify-between px-6 py-7 sm:px-10 lg:min-h-screen lg:px-14 lg:py-10">
          <header className="auth-rise flex items-start justify-between gap-6">
            <Link to="/" className="group inline-flex items-baseline gap-2.5 text-ivory">
              <span className="font-display text-[27px] font-semibold tracking-[-0.045em]">
                MernBooking
              </span>
              <span className="hidden font-label text-[8px] uppercase tracking-[0.3em] text-ivory/60 sm:inline">
                stays &amp; stories
              </span>
            </Link>
            <span className="font-label text-[9px] uppercase tracking-[0.3em] text-ivory/60">
              {pageIndex}
            </span>
          </header>

          <div className="max-w-[650px] py-12 lg:py-0">
            <p className="auth-kicker auth-rise auth-delay-1 font-label text-[10px] font-medium uppercase tracking-[0.32em]">
              <span aria-hidden="true" className="mr-3 inline-block h-px w-7 bg-saffron align-middle" />
              {eyebrow}
            </p>
            <h1 className="auth-photo-copy auth-rise auth-delay-2 mt-4 font-display text-[clamp(3rem,7.1vw,6.1rem)] font-light leading-[0.88] tracking-[-0.06em] text-ivory">
              {headline}
            </h1>
            <p className="auth-photo-copy auth-rise auth-delay-3 mt-6 max-w-[42ch] text-[13px] leading-6 text-ivory/75 sm:text-sm">
              {intro}
            </p>
          </div>

          <figure className="auth-rise auth-delay-4 max-w-[440px] border-t border-ivory/20 pt-5">
            <blockquote className="font-display text-[17px] italic leading-7 text-ivory/90">
              “{quote}”
            </blockquote>
            <figcaption className="mt-2 font-label text-[8px] uppercase tracking-[0.28em] text-ivory/60">
              {quoteSource}
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="auth-warm-glow relative flex min-h-[54vh] flex-col overflow-hidden bg-canvas px-5 py-6 sm:px-10 lg:min-h-screen lg:px-14 lg:py-9">
        <div className="auth-paper pointer-events-none absolute inset-0" aria-hidden="true" />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="group inline-flex items-center gap-2 font-label text-[9px] uppercase tracking-[0.22em] text-text-secondary transition hover:text-text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
            All stays
          </Link>
          <span className="inline-flex items-center gap-1.5 font-label text-[9px] uppercase tracking-[0.22em] text-text-secondary">
            <LockKeyhole className="h-3 w-3" />
            Secure session
          </span>
        </div>

        <div className="relative z-10 flex flex-1 items-center justify-center py-10 lg:py-14">
          <div className="w-full max-w-[430px]">{children}</div>
        </div>

        <div className="relative z-10 flex flex-col gap-1.5 border-t border-border pt-4 font-label text-[8px] uppercase tracking-[0.22em] text-text-secondary sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 MernBooking</span>
          <span>Rooms for the curious</span>
        </div>
      </section>
    </main>
  );
};

export default AuthShell;
