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
    "bg-[var(--hub-primary)] text-[var(--hub-bg)] border border-transparent hover:opacity-90",
  secondary:
    "border border-[var(--hub-border)] bg-[var(--hub-surface-elevated)] text-[var(--hub-text)] hover:border-[var(--hub-secondary)]",
  subtle:
    "border border-[var(--hub-border)] bg-[var(--hub-surface)] text-[var(--hub-text)] hover:border-[var(--hub-secondary)]",
  danger:
    "bg-[#8F2D22] text-white border border-[#8F2D22] hover:bg-[#7A251B]",
  terminal:
    "border border-[#3A3A36] bg-[#1F1F1D] text-[#E6E3DC] hover:text-white hover:border-[#6B6D69]",
  "terminal-primary":
    "border border-[#A64B38] bg-[#A64B38] text-[#F5F3EE] hover:bg-[#8E3F2E]",
};

const SIZE_CLASSES: Record<ActionButtonSize, string> = {
  xs: "px-2.5 py-1 text-xs gap-1.5 rounded-[var(--hub-control-radius)]",
  sm: "px-3.5 py-2 text-xs gap-1.5 rounded-[var(--hub-control-radius)]",
  md: "px-4 py-2.5 text-sm gap-2 rounded-[var(--hub-control-radius)]",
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
      className={`relative overflow-hidden inline-flex items-center justify-center font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--hub-secondary)] cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
        VARIANT_CLASSES[variant]
      } ${SIZE_CLASSES[size]} ${fullWidth ? "w-full" : ""} ${
        loading ? "ring-1 ring-[var(--hub-secondary)]/45" : ""
      } ${className}`}
      {...rest}
    >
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
