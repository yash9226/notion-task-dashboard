import { validate as isUuid } from "uuid";

/**
 * Validate a client token before it ever touches Notion.
 *
 * Tokens are UUIDs. Validating the *shape* up front means malformed or
 * injection-style values are rejected with a 400 and never reach the database
 * query. It also keeps the mock and Notion code paths consistent.
 */
export function isValidToken(token: string | undefined | null): token is string {
  if (!token || typeof token !== "string") return false;
  return isUuid(token);
}
