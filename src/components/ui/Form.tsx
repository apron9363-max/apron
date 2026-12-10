"use client";

import * as React from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ *
 * Shared form primitives.
 *
 * The admin console input flow uses these so every form reads the same
 * way: a label, a control, optional helper text, and an inline error.
 * ------------------------------------------------------------------ */

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  id?: string;
  className?: string;
}

/** Bare switch control used for boolean inputs. */
export function Toggle({ checked, onChange, disabled, id, className }: ToggleProps) {
  return (
    <button
      type="button"
      id={id}
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-6 w-11 shrink-0 rounded-full border transition disabled:cursor-not-allowed disabled:opacity-50",
        checked
          ? "bg-sherryblossom-gold/30 border-sherryblossom-gold/50"
          : "bg-white/5 border-white/10",
        className,
      )}
    >
      <span
        className={cn(
          "absolute top-[2px] left-[2px] h-5 w-5 rounded-full bg-white transition-transform",
          checked ? "translate-x-5" : "translate-x-0",
        )}
      />
    </button>
  );
}

export interface ToggleFieldProps {
  label: React.ReactNode;
  description?: React.ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}

/** Row that pairs a label + description with a Toggle switch. */
export function ToggleField({
  label,
  description,
  checked,
  onChange,
  disabled,
  className,
}: ToggleFieldProps) {
  return (
    <div className={cn("glass !p-3 flex items-center justify-between gap-3", className)}>
      <div className="min-w-0">
        <div className="text-xs font-medium text-white">{label}</div>
        {description ? (
          <div className="text-[11px] text-white/50">{description}</div>
        ) : null}
      </div>
      <Toggle checked={checked} onChange={onChange} disabled={disabled} />
    </div>
  );
}

export interface FormFieldProps {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: string;
  htmlFor?: string;
  className?: string;
  children: React.ReactNode;
}

/** Wrapper for custom controls that need the standard label/hint/error layout. */
export function FormField({
  label,
  hint,
  error,
  htmlFor,
  className,
  children,
}: FormFieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label ? (
        <label htmlFor={htmlFor} className="text-sm font-medium text-white/80">
          {label}
        </label>
      ) : null}
      {children}
      {hint ? (
        <span className="text-[11px] leading-snug text-white/50">{hint}</span>
      ) : null}
      {error ? <span className="text-xs text-red-400">{error}</span> : null}
    </div>
  );
}

type FormAlertVariant = "error" | "warning" | "success" | "info";

const ALERT_STYLES: Record<
  FormAlertVariant,
  { cls: string; Icon: LucideIcon; iconCls: string }
> = {
  error: {
    cls: "border-red-400/30 bg-red-500/10 text-red-200",
    Icon: AlertCircle,
    iconCls: "text-red-300",
  },
  warning: {
    cls: "border-yellow-400/20 bg-yellow-500/10 text-yellow-200",
    Icon: AlertTriangle,
    iconCls: "text-yellow-300",
  },
  success: {
    cls: "border-green-400/30 bg-green-500/10 text-green-200",
    Icon: CheckCircle2,
    iconCls: "text-green-300",
  },
  info: {
    cls: "border-sky-400/30 bg-sky-500/10 text-sky-200",
    Icon: Info,
    iconCls: "text-sky-300",
  },
};

export interface FormAlertProps {
  variant?: FormAlertVariant;
  title?: React.ReactNode;
  children?: React.ReactNode;
  onDismiss?: () => void;
  className?: string;
}

/** Inline status/error/warning banner used above form fields. */
export function FormAlert({
  variant = "info",
  title,
  children,
  onDismiss,
  className,
}: FormAlertProps) {
  const { cls, Icon, iconCls } = ALERT_STYLES[variant];
  return (
    <div className={cn("rounded-xl border p-3 text-xs flex items-start gap-2", cls, className)}>
      <Icon size={14} className={cn("shrink-0 mt-0.5", iconCls)} />
      <div className="min-w-0 flex-1">
        {title ? <div className="font-semibold">{title}</div> : null}
        {children ? <div className={cn(title && "mt-0.5")}>{children}</div> : null}
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="text-white/50 hover:text-white"
        >
          <X size={14} />
        </button>
      ) : null}
    </div>
  );
}
