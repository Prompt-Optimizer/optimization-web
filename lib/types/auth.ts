export interface User {
  id: string;
  email: string;
  name: string;
  picture?: string;
  provider?: "google" | "email";
}

export interface SignUpDto {
  email: string;
  password: string;
  name: string;
}

export interface SignInDto {
  email: string;
  password: string;
}

export interface GoogleAuthDto {
  token: string;
}

export interface UserResponseDto {
  id: string;
  email: string;
  name: string;
  avatar_url?: string;
}

export type AuthApiResponse = UserResponseDto &
  Record<string, unknown> & {
    user?: UserResponseDto;
    access_token?: string;
    accessToken?: string;
    refreshToken?: string;
    token?: string;
  };
