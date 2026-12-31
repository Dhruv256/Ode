import "server-only";
import { randomUUID } from "node:crypto";
import { database } from "@/lib/database";
import { RequestError } from "@/lib/serverAuth";
import { storageRequest } from "@/features/hamper/server/storage";

const bucket = "object/new-year-wish-photos";
export async function sweep() {
  const sql = database();
  const rows = await sql`select path from new_year_cleanup where due<=now() order by due limit 100`;
  if (!rows.length) return;
  const prefixes = rows.map((r) => r.path);
  await storageRequest(bucket, { method: "DELETE", body: JSON.stringify({ prefixes }) });
  await sql`delete from new_year_cleanup where path in ${sql(prefixes)}`;
}
export function parsePhoto(src: string) {
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(src);
  if (!match) throw new RequestError("Use JPEG, PNG or WebP.");
  const [, format, data] = match;
  const b = Buffer.from(data, "base64");
  const hex = (offset: number, length: number) => b.subarray(offset, offset + length).toString("hex");
  const valid =
    b.length >= 64 &&
    b.length <= 900000 &&
    (format === "jpeg"
      ? hex(0, 3) === "ffd8ff" && hex(b.length - 2, 2) === "ffd9" && b.includes(Buffer.from([255, 218]))
      : format === "png"
        ? hex(0, 16) === "89504e470d0a1a0a0000000d49484452" && hex(b.length - 8, 8) === "49454e44ae426082"
        : hex(0, 4) === "52494646" && b.readUInt32LE(4) === b.length - 8 && hex(8, 7) === "57454250565038");
  if (!valid) throw new RequestError("Invalid or oversized image.");
  return { b, format };
}
export async function upload(src: string) {
  const { b, format } = parsePhoto(src);
  const path = randomUUID() + "." + (format === "jpeg" ? "jpg" : format);
  // Reserve first so even a terminated upload is collected by the daily cron.
  await database()`insert into new_year_cleanup(path,due) values(${path},now()+interval '1 day')`;
  await storageRequest(bucket + "/" + path, {
    method: "POST",
    headers: { "content-type": "image/" + format },
    body: new Uint8Array(b),
  });
  return path;
}
export async function serve(path: string) {
  const r = await storageRequest(bucket + "/" + path);
  return new Response(r.body, {
    headers: {
      "Content-Type": "image/" + (path.endsWith(".jpg") ? "jpeg" : path.split(".").pop()),
      "Cache-Control": "private, no-store",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
