import "server-only";

const ALLOWED_HOSTS = [/\.public\.blob\.vercel-storage\.com$/, /\.supabase\.co$/];

/**
 * Images must be uploaded (Vercel Blob / local uploads) rather than hotlinked from
 * third-party sites. Returns an error message for disallowed URLs.
 */
export function checkImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("/")) return null;
  try {
    const u = new URL(url);
    if (u.protocol === "https:" && ALLOWED_HOSTS.some((re) => re.test(u.hostname))) return null;
  } catch {
    return `"${url}" is not a valid image URL.`;
  }
  return `Please upload the image instead of linking to ${url}. Hotlinked images are not allowed.`;
}

export function checkImages(urls: (string | null | undefined)[]) {
  for (const u of urls) {
    const err = checkImageUrl(u);
    if (err) return err;
  }
  return null;
}
