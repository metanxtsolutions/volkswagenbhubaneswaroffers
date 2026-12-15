/** Hides anything that looks like a credential in an API response before it is shown or printed. */
export function redactSecrets(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactSecrets);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, /token|secret|key|password|auth/i.test(k) ? "[hidden]" : redactSecrets(v)]),
    );
  }
  return typeof value === "string" && /^[A-Za-z0-9_\-.]{40,}$/.test(value) ? "[hidden]" : value;
}
