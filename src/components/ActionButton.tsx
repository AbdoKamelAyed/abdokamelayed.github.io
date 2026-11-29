import React from "react";

export type ActionButtonVariant =
  | "primary"
  | "secondary"
  | "subtle"
  | "danger"
  | "terminal"
  | "terminal-primary";

export type ActionButtonSize = "xs" | "sm" | "md";

export const OrbitalSpinner: React.FC<{ className?: string }> = ({ className = "w-3.5 h-3.5" }) => (
  <span
    aria-hidden="true"
    className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
  >
    <span className="absolute inset-0 rounded-full border-[1.75px] border-current/25 border-t-current hub-btn-orbit-outer" />
    <span className="w-[55%] h-[55%] rounded-full border-[1.5px] border-transparent border-b-current/85 hub-btn-orbit-inner" />
  </span>
);

const VARIANT_CLASSES: Record<ActionButtonVariant, string> = {
  primary:
    "bg-[var(--hub-primary)] text-[var(--hub-bg)] border border-transparent hover:opacity-92 shadow-xs",
  secondary:
    "border border-[var(--hub-border)] bg-[var(--hub-bg)] text-[var(--hub-text)] hover:border-[var(--hub-secondary)] hover:bg-black/[0.03] dark:hover:bg-white/[0.04]",
  subtle:
    "border border-[var(--hub-border)] hub-subtle text-[var(--hub-text)] hover:border-[var(--hub-secondary)]",
  danger:
    "bg-red-600 text-white border border-red-600 hover:bg-red-700",
  terminal:
    "border border-slate-700 bg-slate-900 text-slate-200 hover:text-white hover:bg-slate-800 hover:border-slate-500",
  "terminal-primary":
    "border border-emerald-500/40 bg-emerald-600 text-white hover:bg-emerald-500 shadow-xs",
};

const SIZE_CLASSES: Record<ActionButtonSize, string> = {
  xs: "px-2.5 py-1 text-xs gap-1.5 rounded-md",
  sm: "px-3.5 py-2 text-xs gap-1.5 rounded-lg",
  md: "px-4 py-2.5 text-sm gap-2 rounded-lg",
};

export interface ActionButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  loadingText?: string;
  icon?: React.ReactNode;
  variant?: ActionButtonVariant;
  size?: ActionButtonSize;
  fullWidth?: boolean;
  showProgressRail?: boolean;
}

export const ActionButton: React.FC<ActionButtonProps> = ({
  loading = false,
  loadingText,
  icon,
  variant = "primary",
  size = "sm",
  fullWidth = false,
  showProgressRail = true,
  disabled,
  className = "",
  children,
  type = "button",
  ...rest
}) => {
  const isDisabled = Boolean(disabled || loading);

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      data-loading={loading ? "true" : "false"}
      className={`relative overflow-hidden inline-flex items-center justify-center font-semibold whitespace-nowrap shrink-0 transition-[transform,opacity,background-color,border-color] duration-150 ease-out active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 cursor-pointer disabled:cursor-not-allowed disabled:opacity-65 ${
        VARIANT_CLASSES[variant]
      } ${SIZE_CLASSES[size]} ${fullWidth ? "w-full" : ""} ${
        loading ? "ring-1 ring-blue-500/35 dark:ring-blue-400/35" : ""
      } ${className}`}
      {...rest}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <span className="block w-1/2 h-full bg-gradient-to-r from-transparent via-white/25 dark:via-white/15 to-transparent hub-btn-shimmer-layer" />
        </span>
      )}

      <span className="relative z-10 inline-flex items-center justify-center gap-1.5 min-w-0">
        {loading ? <OrbitalSpinner /> : icon}
        <span className="truncate">{loading && loadingText ? loadingText : children}</span>
      </span>

      {loading && showProgressRail && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-current/15 overflow-hidden"
        >
          <span className="block w-full h-full bg-current/80 hub-btn-rail-sweep" />
        </span>
      )}
    </button>
  );
};
