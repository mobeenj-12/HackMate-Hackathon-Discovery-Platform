export interface PasswordCheckResult {
  key: string;
  label: string;
  met: boolean;
}

export interface PasswordValidationResult {
  isValid: boolean;
  checks: PasswordCheckResult[];
  errorMessage: string | null;
}

/**
 * Evaluates a signup password against HackMate's password complexity policy:
 * at least 8 characters, 1 uppercase letter, 1 digit, and 1 special character.
 */
export function validatePassword(password: string): PasswordValidationResult {
  const checks: PasswordCheckResult[] = [
    {
      key: 'minLength',
      label: 'At least 8 characters',
      met: password.length >= 8,
    },
    {
      key: 'uppercase',
      label: 'At least 1 capital letter (A-Z)',
      met: /[A-Z]/.test(password),
    },
    {
      key: 'number',
      label: 'At least 1 number (0-9)',
      met: /[0-9]/.test(password),
    },
    {
      key: 'specialChar',
      label: 'At least 1 special character (e.g. !@#$%^&*)',
      met: /[^A-Za-z0-9\s]/.test(password),
    },
  ];

  const unmet = checks.filter((c) => !c.met).map((c) => c.label.toLowerCase());
  const isValid = unmet.length === 0;

  return {
    isValid,
    checks,
    errorMessage: isValid
      ? null
      : `Password must include: ${unmet.join(', ')}.`,
  };
}
