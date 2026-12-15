import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: string;
  wrapperClassName?: string;
  /** Element pinned to the right inside the field, e.g. a password toggle. */
  rightElement?: React.ReactNode;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, wrapperClassName, label, hint, error, id, onFocus, rightElement, ...props }, ref) => {
    const inputId = id ?? props.name;

    // Some browsers (and password managers / autofill) highlight the entire
    // value the moment a field receives focus. Collapse that auto-selection to
    // the end of the text so the caret behaves as if the user simply clicked in.
    // Manual selection (drag, double-click, Ctrl+A, keyboard) is left alone
    // because it never leaves the whole value selected at the moment of focus.
    const handleFocus = React.useCallback(
      (event: React.FocusEvent<HTMLInputElement>) => {
        const el = event.currentTarget;
        requestAnimationFrame(() => {
          const { value, selectionStart, selectionEnd } = el;
          if (value.length > 0 && selectionStart === 0 && selectionEnd === value.length) {
            el.setSelectionRange(value.length, value.length);
          }
        });
        onFocus?.(event);
      },
      [onFocus],
    );

    return (
      <div className={cn("flex flex-col gap-1.5", wrapperClassName)}>
        {label ? (
          <label
            htmlFor={inputId}
            className="text-sm font-medium text-white/80"
          >
            {label}
          </label>
        ) : null}
        <div className="relative">
          <input
            ref={ref}
            id={inputId}
            className={cn(
              "input-base",
              error && "border-red-400/70 focus:border-red-400 focus:ring-red-400/50",
              rightElement && "pr-11",
              className,
            )}
            onFocus={handleFocus}
            {...props}
          />
          {rightElement ? (
            <div className="absolute inset-y-0 right-3 flex items-center">
              {rightElement}
            </div>
          ) : null}
        </div>
        {hint ? (
          <span className="text-[11px] leading-snug text-white/50">{hint}</span>
        ) : null}
        {error ? <span className="text-xs text-red-400">{error}</span> : null}
      </div>
    );
  },
);
Input.displayName = "Input";

export { Input };
