import { it, expect, vi } from "vitest";
import { GET, POST, DELETE } from "@/app/api/new-year/admin/route";
import { requireAdmin } from "@/features/new-year/auth";
import { parsePhoto } from "@/features/new-year/storage";
import { save, getGreeting } from "@/features/new-year/server";
import { mergeDrafts, type Row } from "@/features/new-year/recovery";

it("restores unsaved text and photos without changing live links or duplicating saved rows", () => {
  const edit: Row = { id:"one", key:"temp", name:"A", dirty:true, message:"my note", theme:"retro_os",
    tone:"funny", published:false, photos:["data:image/jpeg;base64,abc"] };
  const fresh = { ...edit, id:undefined, key:"new" };
  const cloud = { ...edit, message:"old", photos:[], published:true, token:"original" };
  const result = mergeDrafts([cloud, {...cloud,id:"two"}], [fresh,edit]);
  expect(result).toHaveLength(3);
  expect(result[0]).toEqual(fresh);
  expect(result[1]).toMatchObject({...edit, published:true, token:"original"});
  expect(result[2].id).toBe("two");
});

const state = vi.hoisted(() => ({
  id: "user_fixture",
  email: "ddgy1234a@gmail.com",
  strategy: "oauth_google",
  verified: "verified",
}));
vi.mock("@clerk/nextjs/server", () => ({
  auth: async () => ({ userId: state.id, sessionId: "session" }),
  clerkClient: async () => ({
    users: {
      getUser: async () => ({
        primaryEmailAddress: { emailAddress: state.email, verification: { status: state.verified } },
        externalAccounts: [
          { provider: "oauth_google", emailAddress: state.email, verification: { status: state.verified } },
        ],
      }),
    },
    sessions: { getSession: async () => ({ userId: state.id, status: "active", clientId: "client" }) },
    clients: {
      getClient: async () => ({
        lastAuthenticationStrategy: state.strategy,
        lastActiveSessionId: "session",
        sessions: [{ id: "session", status: "active" }],
      }),
    },
  }),
}));
it("requires the verified owner and Google strategy before reading data or accepting mutations", async () => {
  vi.stubEnv("NEXT_PUBLIC_CLERK_ENABLED", "true");
  vi.stubEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "pk_test_fixture");
  vi.stubEnv("CLERK_SECRET_KEY", "fixture");
  try {
    expect(await requireAdmin()).toBe("user_fixture");
    for (const change of [
      { id: "" },
      { email: "other@example.com" },
      { strategy: "password" },
      { verified: "unverified" },
    ]) {
      const original = { ...state };
      Object.assign(state, change);
      for (const [method, handler] of Object.entries({ GET, POST, DELETE })) {
        const response = await handler(new Request("https://example.org/api/new-year/admin", { method }));
        expect(response.status).toBe(state.id ? 403 : 401);
      }
      Object.assign(state, original);
    }
    vi.stubEnv("NEXT_PUBLIC_CLERK_ENABLED", "false");
    await expect(requireAdmin()).rejects.toMatchObject({ status: 503 });
  } finally {
    vi.unstubAllEnvs();
  }
});
it("rejects invalid tokens, unsupported values and unsafe uploads", async () => {
  expect(await getGreeting("guess")).toBeNull();
  const input = { name: "A", theme: "retro_os", tone: "funny", message: "", published: true, photos: [] };
  for (const change of [
    { theme: "other" },
    { tone: "constructor" },
    { photos: ["a", "b", "c", "d"] },
    { name: " " },
    { message: "a".repeat(1501) },
  ])
    await expect(save("fixture", { ...input, ...change })).rejects.toMatchObject({ status: 400 });
  for (const src of [
    "data:image/svg+xml;base64,AAAA",
    "data:image/jpeg;base64," + "A".repeat(100),
    "https://example.org/image.png",
  ])
    expect(() => parsePhoto(src)).toThrow();
});
