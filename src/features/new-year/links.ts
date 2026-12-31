export function nameSlug(name: string) {
  return name.normalize("NFC").toLowerCase().trim()
    .replace(/['’]/g, "")
    .replace(new RegExp("[^\\p{L}\\p{M}\\p{N}]+", "gu"), "-")
    .replace(/^-+|-+$/g, "") || "friend";
}

// The name is cosmetic. Keep a private key even for two friends with the same name.
export function wishPath(name: string, token: string) {
  const bytes = token.slice(0, 36).match(/../g)!;
  const key = btoa(String.fromCharCode(...bytes.map(pair => parseInt(pair, 16))))
    .replace(/\+/g, "-").replace(/\//g, "_");
  return "/new-year/wish/" + encodeURIComponent(nameSlug(name)) + "?k=" + key;
}
