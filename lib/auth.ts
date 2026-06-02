const TOKEN_KEY = "po_access_token";

export type AuthTokens = {
  accessToken: string;
  refreshToken?: string;
};

export type SignInBody = {
  email: string;
  password: string;
};

export type SignUpBody = {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
};

export const getToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
};

const saveTokens = (tokens: AuthTokens): void => {
  localStorage.setItem(TOKEN_KEY, tokens.accessToken);
};

export const clearTokens = (): void => {
  localStorage.removeItem(TOKEN_KEY);
};

const parseError = async (res: Response, fallback: string): Promise<string> => {
  try {
    const body = await res.json();
    return body?.message ?? body?.error ?? fallback;
  } catch {
    return (await res.text().catch(() => "")) || fallback;
  }
};

export const signIn = async (body: SignInBody): Promise<AuthTokens> => {
  const res = await fetch("/api/auth/sign-in", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(await parseError(res, `sign-in failed (${res.status})`));
  }
  const data = (await res.json()) as AuthTokens;
  saveTokens(data);
  return data;
};

export const signUp = async (body: SignUpBody): Promise<AuthTokens> => {
  const res = await fetch("/api/auth/sign-up", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(await parseError(res, `sign-up failed (${res.status})`));
  }
  const data = (await res.json()) as AuthTokens;
  saveTokens(data);
  return data;
};
