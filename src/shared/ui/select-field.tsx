import { forwardRef, useId, type SelectHTMLAttributes } from 'react';
import { clsx } from 'clsx';

export interface ISelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  readonly label: string;
  readonly options: readonly { readonly value: string; readonly label: string }[];
}

/** Seleção com rótulo visível, no mesmo desenho do `TextField`. */
export const SelectField = forwardRef<HTMLSelectElement, ISelectFieldProps>(function SelectField(
  { label, options, className, id, ...rest },
  ref,
) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={selectId} className="text-sm font-medium">
        {label}
      </label>
      <select
        ref={ref}
        id={selectId}
        className={clsx(
          'h-12 rounded-field border border-line bg-surface px-4 text-base text-ink',
          'outline-none focus:border-ink focus:ring-4 focus:ring-brand/60',
          className,
        )}
        {...rest}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
});
