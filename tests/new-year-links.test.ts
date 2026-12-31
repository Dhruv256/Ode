import { expect, it, vi } from "vitest";
import { nameSlug, wishPath } from "@/features/new-year/links";
import { resolveWishToken } from "@/features/new-year/server";

const query = vi.hoisted(() => vi.fn());
vi.mock("@/lib/database", () => ({ database: () => query }));
vi.mock("@clerk/nextjs/server", () => ({}));

it("uses the name in the path and requires an unambiguous private key", async () => {
  const token = "fe".repeat(32);
  const path = wishPath("  Ana O’Neil  ", token);
  expect(path).toMatch(/^\/new-year\/wish\/ana-oneil\?k=[a-zA-Z0-9_-]{24}$/);
  expect(nameSlug("મીત શાહ")).toBe("મીત-શાહ");
  expect(wishPath("Ana O’Neil", "ab".repeat(32))).not.toBe(path);
  expect(await resolveWishToken(token)).toBe(token);
  expect(await resolveWishToken("ana-oneil")).toBeNull();
  expect(await resolveWishToken("ana-oneil", "invalid")).toBeNull();
  expect(query).not.toHaveBeenCalled();
  const key = path.split("?k=")[1];
  query.mockResolvedValueOnce([{ public_token: token }]).mockResolvedValueOnce([]).mockResolvedValueOnce([{}, {}]);
  expect(await resolveWishToken("ana-oneil", key)).toBe(token);
  expect(query.mock.calls[0][1]).toBe(token.slice(0, 36) + "%");
  expect(await resolveWishToken("ana-oneil", key)).toBeNull();
  expect(await resolveWishToken("ana-oneil", key)).toBeNull();
});
