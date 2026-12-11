const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface AuthFormErrors {
  name?: string;
  email?: string;
  password?: string;
}

export function validateLoginForm(email: string, password: string): AuthFormErrors {
  const errors: AuthFormErrors = {};

  if (!EMAIL_REGEX.test(email.trim())) {
    errors.email = 'Valid email is required';
  }
  if (!password) {
    errors.password = 'Password is required';
  }

  return errors;
}

export function validateRegisterForm(
  name: string,
  email: string,
  password: string,
): AuthFormErrors {
  const errors: AuthFormErrors = {};

  if (!name.trim()) {
    errors.name = 'Name is required';
  }
  if (!EMAIL_REGEX.test(email.trim())) {
    errors.email = 'Valid email is required';
  }
  if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters';
  }

  return errors;
}
