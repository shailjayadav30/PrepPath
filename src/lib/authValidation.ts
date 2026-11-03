// Checks for the sign-in and sign-up forms, run before anything is sent to the server.
// Limits match the backend: better-auth's default password length (8-128) and the
// profile name limit (1-60).
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;
export const NAME_MAX = 60;

// Simple shape check (something@something.tld); the server has the final say
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email: string): string | null {
  const value = email.trim();
  if (!value) return "Enter your email.";
  if (!EMAIL_PATTERN.test(value)) return "Enter a valid email, like name@example.com.";
  return null;
}

// Sign-in only needs a password; its length was checked when the account was created
export function validateSignInPassword(password: string): string | null {
  return password ? null : "Enter your password.";
}

export function validateNewPassword(password: string): string | null {
  if (!password) return "Choose a password.";
  if (password.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (password.length > PASSWORD_MAX) return `Use at most ${PASSWORD_MAX} characters.`;
  return null;
}

export function validateName(name: string): string | null {
  const value = name.trim();
  if (!value) return "Enter your name.";
  if (value.length > NAME_MAX) return `Keep it under ${NAME_MAX} characters.`;
  return null;
}
