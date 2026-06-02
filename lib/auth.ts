import type {
  AuthApiResponse,
  GoogleAuthDto,
  SignInDto,
  SignUpDto,
  User,
  UserResponseDto,
} from "./types/auth";

// Same-origin via Next.js rewrite (/api/* → ${GATEWAY_URL}/api/v1/*).
// access/refresh tokens are expected in HttpOnly cookies set by the backend.
const API_PREFIX = "/api";

const defaultFetchInit: RequestInit = {
  credentials: "include",
};

function extractErrorMessage(data: unknown, fallback: string): string {
  if (!data || typeof data !== "object") return fallback;
  const d = data as Record<string, unknown>;
  if (typeof d.message === "string") return d.message;
  if (Array.isArray(d.message) && d.message.length && typeof d.message[0] === "string") {
    return d.message[0];
  }
  if (typeof d.error === "string") return d.error;
  if (d.error && typeof d.error === "object" && typeof (d.error as { message?: string }).message === "string") {
    return (d.error as { message: string }).message;
  }
  return fallback;
}

async function apiPostJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(path, {
    ...defaultFetchInit,
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text) as unknown;
    } catch {
      data = { message: text };
    }
  }

  if (!res.ok) {
    throw new Error(extractErrorMessage(data, res.statusText || "Request failed"));
  }

  return data as T;
}

function dtoToUser(dto: UserResponseDto, provider: User["provider"]): User {
  return {
    id: dto.id,
    email: dto.email,
    name: dto.name,
    picture: dto.avatar_url,
    provider,
  };
}

export function parseAuthResponse(
  data: AuthApiResponse,
  provider: User["provider"],
): User {
  let userDto: UserResponseDto | null = null;
  if (data.user && typeof data.user === "object" && "id" in data.user && "email" in data.user) {
    userDto = data.user as UserResponseDto;
  } else if (typeof data.id === "string" && typeof data.email === "string") {
    userDto = {
      id: data.id,
      email: data.email,
      name: typeof data.name === "string" ? data.name : "",
      avatar_url: typeof data.avatar_url === "string" ? data.avatar_url : undefined,
    };
  }

  if (!userDto) {
    throw new Error("Invalid auth response: missing user");
  }

  return dtoToUser(userDto, provider);
}

export async function signUp(dto: SignUpDto): Promise<User> {
  const data = await apiPostJson<AuthApiResponse>(`${API_PREFIX}/auth/sign-up`, dto);
  return parseAuthResponse(data, "email");
}

export async function signIn(dto: SignInDto): Promise<User> {
  const data = await apiPostJson<AuthApiResponse>(`${API_PREFIX}/auth/sign-in`, dto);
  return parseAuthResponse(data, "email");
}

/** dto.token is the Google id_token (JWT) returned by GIS; backend verifies via JWKS. */
export async function signInWithGoogle(dto: GoogleAuthDto): Promise<User> {
  const data = await apiPostJson<AuthApiResponse>(`${API_PREFIX}/auth/google`, dto);
  return parseAuthResponse(data, "google");
}

export async function signOutSession(): Promise<void> {
  try {
    await fetch(`${API_PREFIX}/auth/sign-out`, {
      ...defaultFetchInit,
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: "{}",
    });
  } catch {
    /* network / missing route — swallow */
  }
}
