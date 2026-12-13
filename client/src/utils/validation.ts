// Form checks done in the browser BEFORE sending data. They give quick feedback,
// but the backend repeats every check, because the browser can be bypassed.
// Each function returns an error message, or "" when the value is fine.

export function emailError(value: string): string {
  if (!value.trim()) return "Email is required";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) return "Enter a valid email address";
  return "";
}

export function passwordError(value: string): string {
  if (!value) return "Password is required";
  if (value.length < 8) return "Password must be at least 8 characters";
  if (value.length > 72) return "Password must be at most 72 characters";
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) {
    return "Password must contain at least one letter and one number";
  }
  return "";
}

export function nameError(value: string): string {
  const length = value.trim().length;
  if (length < 2) return "Name must be at least 2 characters";
  if (length > 100) return "Name must be at most 100 characters";
  return "";
}

export function phoneError(value: string): string {
  if (!value.trim()) return "";
  if (value.trim().length > 30) return "Phone must be at most 30 characters";
  if (!/^[0-9+\-() ]+$/.test(value.trim())) return "Use digits, spaces and + - ( ) only";
  return "";
}

export function maxLengthError(value: string, max: number, label: string): string {
  return value.trim().length > max ? `${label} must be at most ${max} characters` : "";
}

// True when no field has an error
export function isValid(errors: Record<string, string>): boolean {
  return Object.values(errors).every((message) => message === "");
}
