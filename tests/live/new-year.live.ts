import { expect, it, vi } from "vitest";
import { loadEnvConfig } from "@next/env";
import { randomUUID } from "node:crypto";
import { database } from "@/lib/database";
import { adminRead, save, remove, getGreeting, publicPhoto } from "@/features/new-year/server";
import { notes, type Wish } from "@/features/new-year/model";
import { readFileSync } from "node:fs";
vi.mock("@clerk/nextjs/server", () => ({}));

it("persists private drafts and revokes both published pages and photos", async () => {
  loadEnvConfig(process.env.ODE_ENV_DIR || process.cwd());
  const sql = database();
  const user = "new-year-check-" + randomUUID();
  try {
    const photo = "data:image/png;base64," + readFileSync("Ode Favicon.png").toString("base64");
    const input: Wish = {
      name: "Test friend",
      theme: "retro_os",
      tone: "funny",
      message: "",
      photos: [photo, photo, photo],
      published: false,
    };
    const draft = await save(user, input);
    expect(await getGreeting(draft.token!)).toBeNull();
    expect((await publicPhoto(draft.token!, "1")).status).toBe(404);
    expect((await adminRead(user + "other", null)).status).toBe(200);
    expect(await (await adminRead(user + "other", null)).json()).toEqual([]);
    await expect(remove(user + "other", draft.id!)).rejects.toMatchObject({ status: 404 });
    const live = await save(user, { ...draft, published: true });
    const greeting = await getGreeting(live.token!);
    expect(greeting?.message).toBe(notes.funny);
    expect(Object.keys(greeting!).sort()).toEqual(["message", "name", "photos", "theme", "tone"]);
    expect((await (await publicPhoto(live.token!, "2")).arrayBuffer()).byteLength).toBeGreaterThan(64);
    const edited = await save(user, {
      ...live,
      theme: "midnight",
      message: "Personal note",
      photos: [live.photos[2]],
    });
    expect((await getGreeting(live.token!))?.message).toBe("Personal note");
    expect((await publicPhoto(live.token!, "2")).status).toBe(404);
    await save(user, { ...edited, published: false });
    expect(await getGreeting(live.token!)).toBeNull();
    expect((await publicPhoto(live.token!, "1")).status).toBe(404);
    await remove(user, live.id!);
    expect(await getGreeting(live.token!)).toBeNull();
  } finally {
    for (const row of await sql`select w.id from new_year_wishes w join new_year_creators c on c.id=w.owner_id where c.clerk_id=${user}`)
      await remove(user, row.id);
    await sql`delete from new_year_creators where clerk_id=${user}`;
    await sql.end();
  }
});
