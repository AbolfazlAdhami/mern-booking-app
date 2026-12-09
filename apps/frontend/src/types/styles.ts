import type { ReactNode } from "react";

export interface LayoutProps {
  children: React.ReactNode;
  home?: boolean;
}


export type AuthShellProps = {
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

export type StarRatingFilterProps = {
  selectStars: string[];
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
};

export type ToastProps = {
  message: string;
  type: "SUCCESS" | "ERROR";
  onClose: () => void;
};
