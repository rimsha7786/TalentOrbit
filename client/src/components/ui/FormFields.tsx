import { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes, useId } from "react";

// Reusable form fields: label + input + hint + error message in one consistent look.

interface FieldMeta {
  label: string;
  error?: string;
  hint?: string;
}

function FieldWrapper({
  id,
  label,
  error,
  hint,
  children,
}: FieldMeta & { id: string; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      {children}
      {error ? <p className="field-error">{error}</p> : hint ? <p className="field-hint">{hint}</p> : null}
    </div>
  );
}

export function TextField({
  label,
  error,
  hint,
  id,
  ...rest
}: FieldMeta & InputHTMLAttributes<HTMLInputElement>) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <FieldWrapper id={fieldId} label={label} error={error} hint={hint}>
      <input id={fieldId} className={`input ${error ? "input-error" : ""}`} aria-invalid={Boolean(error)} {...rest} />
    </FieldWrapper>
  );
}

export function SelectField({
  label,
  error,
  hint,
  id,
  children,
  ...rest
}: FieldMeta & SelectHTMLAttributes<HTMLSelectElement>) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <FieldWrapper id={fieldId} label={label} error={error} hint={hint}>
      <select id={fieldId} className={`input ${error ? "input-error" : ""}`} aria-invalid={Boolean(error)} {...rest}>
        {children}
      </select>
    </FieldWrapper>
  );
}

export function TextAreaField({
  label,
  error,
  hint,
  id,
  ...rest
}: FieldMeta & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <FieldWrapper id={fieldId} label={label} error={error} hint={hint}>
      <textarea
        id={fieldId}
        className={`input textarea ${error ? "input-error" : ""}`}
        aria-invalid={Boolean(error)}
        {...rest}
      />
    </FieldWrapper>
  );
}
