// Reads the JWT secret from .env. The server refuses to start without a good one.
export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error(
      "JWT_SECRET is missing or too short. Set a random string of 16+ characters in server/.env"
    );
  }
  return secret;
}
