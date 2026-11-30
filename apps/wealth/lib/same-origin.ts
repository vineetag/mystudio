/**
 * CSRF guard for cookie-authenticated route handlers — server actions get a
 * same-origin check for free, route handlers don't.
 */
export function isSameOrigin(request: Request): boolean {
  return request.headers.get("sec-fetch-site") === "same-origin"
}
