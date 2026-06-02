export function getGoogleClientId(): string {
  const id =
    (typeof process !== "undefined" && process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID) ||
    "";
  return id.trim();
}

export function isGoogleClientConfigured(): boolean {
  const id = getGoogleClientId();
  return id.length > 0 && id !== "YOUR_GOOGLE_CLIENT_ID";
}
