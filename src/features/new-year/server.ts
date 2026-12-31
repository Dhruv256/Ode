import "server-only";
import { database } from "@/lib/database";
import { RequestError } from "@/lib/serverAuth";
import { notes, themes, tones, type Greeting, type Wish } from "./model";
import { serve, sweep, upload } from "./storage";

export const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const tokenPattern = /^[a-f0-9]{64}$/;
const adminPhoto = "/api/new-year/admin?photo=";

export async function resolveWishToken(id: string, key?: string | string[]) {
  if (key === undefined) return tokenPattern.test(id) ? id : null;
  if (typeof key !== "string" || !/^[A-Za-z0-9_-]{24}$/.test(key)) return null;
  const prefix = Buffer.from(key, "base64url").toString("hex");
  const matches = await database()`select public_token from new_year_wishes
    where public_token like ${prefix + "%"} and is_published limit 2`;
  return matches.length === 1 ? matches[0].public_token as string : null;
}

export async function getGreeting(token: string): Promise<Greeting | null> {
  if (!tokenPattern.test(token)) return null;
  const [row] = await database()`select recipient_name as name,theme,tone,
    coalesce(custom_message,generated_message) as message,
    array(select display_order from new_year_wish_photos where wish_id=w.id order by display_order) as slots
    from new_year_wishes w where public_token=${token} and is_published`;
  if (!row) return null;
  return {
    name: row.name,
    theme: row.theme,
    tone: row.tone,
    message: row.message,
    photos: row.slots.map((n: number) => "/api/new-year/photo/" + token + "/" + n),
  };
}
export async function publicPhoto(token: string, slot: string) {
  if (tokenPattern.test(token) && /^[123]$/.test(slot)) {
    const [row] = await database()`select storage_path from new_year_wish_photos p join new_year_wishes w
      on w.id=p.wish_id where w.is_published and w.public_token=${token} and p.display_order=${Number(slot)}`;
    if (row) return serve(row.storage_path);
  }
  return new Response(null, { status: 404 });
}
export async function adminRead(user: string, photo: string | null) {
  if (photo !== null) {
    if (!uuid.test(photo)) throw new RequestError("Invalid photo.");
    const [row] = await database()`select storage_path from new_year_wish_photos p join new_year_wishes w
      on w.id=p.wish_id join new_year_creators c on w.owner_id=c.id where c.clerk_id=${user} and p.id=${photo}`;
    if (!row) throw new RequestError("Photo unavailable.", 404);
    return serve(row.storage_path);
  }
  return Response.json(await list(user));
}
async function list(user: string, id?: string) {
  return database()<Wish[]>`select w.id, public_token as token,recipient_name as name,theme,tone,
    coalesce(custom_message,'') as message,is_published as published,
    array(select ${adminPhoto}::text || p.id::text from new_year_wish_photos p where p.wish_id=w.id order by display_order) as photos
    from new_year_wishes w join new_year_creators c on c.id=w.owner_id
    where c.clerk_id=${user} and (${id ?? null}::uuid is null or w.id=${id ?? null}) order by w.updated_at desc`;
}
export async function remove(user: string, id: string) {
  if (!uuid.test(id)) throw new RequestError("Invalid wish.");
  const result = await database()`delete from new_year_wishes where id=${id}
    and owner_id=(select id from new_year_creators where clerk_id=${user}) returning id`;
  if (!result.length) throw new RequestError("Wish unavailable.", 404);
  await sweep().catch(() => console.warn("New Year cleanup queued"));
}
export async function save(user: string, input: unknown) {
  const { id, name, tone, theme, photos, published, message } = input as Wish;
  if (
    (id !== undefined && (typeof id !== "string" || !uuid.test(id))) ||
    typeof name !== "string" ||
    !name.trim() ||
    name.length > 80 ||
    typeof message !== "string" ||
    message.length > 1500 ||
    typeof tone !== "string" ||
    !Object.hasOwn(tones, tone) ||
    typeof theme !== "string" ||
    !Object.hasOwn(themes, theme) ||
    typeof published !== "boolean" ||
    !Array.isArray(photos) ||
    photos.length > 3 ||
    photos.some((p) => typeof p !== "string")
  )
    throw new RequestError("Check the name, tone, theme, message and up to three photos.");
  const sql = database();
  const paths = await Promise.all(
    photos.map(async (p) => {
      if (!p.startsWith(adminPhoto)) return { path: await upload(p) };
      const key = p.slice(adminPhoto.length);
      if (!id || !uuid.test(key)) throw new RequestError("Invalid photo.");
      return { key };
    }),
  );
  const saved = await sql.begin(async (tx) => {
    await tx`insert into new_year_creators(clerk_id) values(${user}) on conflict do nothing`;
    const [creator] = await tx`select id from new_year_creators where clerk_id=${user}`;
    const fields = {
      recipient_name: name.trim(),
      tone,
      theme,
      generated_message: notes[tone],
      custom_message: message.trim() || null,
      is_published: published,
    };
    const [row] = id
      ? await tx`update new_year_wishes set ${tx(fields)} where id=${id} and owner_id=${creator.id} returning id`
      : await tx`insert into new_year_wishes ${tx({ ...fields, owner_id: creator.id })} returning id`;
    if (!row) throw new RequestError("Wish unavailable.", 404);
    const keep: string[] = [];
    for (let i = 0; i < paths.length; i++) {
      const photo = paths[i];
      if ("key" in photo && photo.key) {
        const result =
          await tx`update new_year_wish_photos set display_order=${i + 1} where wish_id=${row.id} and id=${photo.key} returning id`;
        if (!result.length || keep.includes(photo.key)) throw new RequestError("Photo unavailable.");
        keep.push(photo.key);
      } else if (photo.path) {
        await tx`delete from new_year_cleanup where path=${photo.path}`;
        const [added] =
          await tx`insert into new_year_wish_photos(wish_id,storage_path,display_order) values(${row.id},${photo.path},${i + 1}) returning id`;
        keep.push(added.id);
      }
    }
    await tx`delete from new_year_wish_photos where wish_id=${row.id} and not (id=any(${keep}::uuid[]))`;
    return row.id;
  });
  if (id) await sweep().catch(() => console.warn("New Year cleanup queued"));
  return (await list(user, saved))[0];
}
