import * as React from "react";
import { cn } from "@/lib/utils";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: string;
  wrapperClassName?: string;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, wrapperClassName, label, hint, error, id, onFocus, ...props }, ref) => {
    const inputId = id ?? props.name;

    // Collapse the browser's full-text auto-selection on focus so the caret
    // behaves as if the user just clicked in. Manual selection is preserved
    // because it never leaves the whole value selected at the moment of focus.
    const handleFocus = React.useCallback(
      (event: React.FocusEvent<HTMLTextAreaElement>) => {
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
        <textarea
          ref={ref}
          id={inputId}
          className={cn(
            "input-base min-h-[80px] resize-y py-2.5",
            error && "border-red-400/70 focus:border-red-400 focus:ring-red-400/50",
            className,
          )}
          onFocus={handleFocus}
          {...props}
        />
        {hint ? (
          <span className="text-[11px] leading-snug text-white/50">{hint}</span>
        ) : null}
        {error ? <span className="text-xs text-red-400">{error}</span> : null}
      </div>
    );
  },
);
Textarea.displayName = "Textarea";

export { Textarea };
