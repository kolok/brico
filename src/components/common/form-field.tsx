"use client";

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";

/** Label + control + help + error, consistent across forms. */
export function FormField({
  label,
  htmlFor,
  description,
  error,
  children,
  required,
}: {
  label: React.ReactNode;
  htmlFor: string;
  description?: React.ReactNode;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={htmlFor}>
        {label}
        {required && <span className="text-destructive">*</span>}
      </FieldLabel>
      {children}
      {description && <FieldDescription>{description}</FieldDescription>}
      {error && <FieldError>{error}</FieldError>}
    </Field>
  );
}
