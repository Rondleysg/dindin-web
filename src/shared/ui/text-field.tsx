import { forwardRef, useId, type InputHTMLAttributes } from 'react';
import { clsx } from 'clsx';

export interface ITextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  readonly label: string;
  readonly error?: string;
}

/** Campo com rótulo visível e erro ligado por `aria-describedby`. */
export const TextField = forwardRef<HTMLInputElement, ITextFieldProps>(function TextField(
  { label, error, className, id, ...rest },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-erro`;

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={inputId} className="text-sm font-medium">
        {label}
      </label>
      <input
        ref={ref}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={clsx(
          'h-13 rounded-field border border-line bg-surface px-4 text-base text-ink',
          'placeholder:text-ink-muted/70 outline-none transition-shadow',
          'focus:border-ink focus:ring-4 focus:ring-brand/60',
          error && 'border-negative',
          className,
        )}
        {...rest}
      />
      {error && (
        <p id={errorId} className="text-sm text-negative">
          {error}
        </p>
      )}
    </div>
  );
});
