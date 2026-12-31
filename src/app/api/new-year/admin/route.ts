import { requireAdmin } from "@/features/new-year/auth";
import { adminRead, remove, save } from "@/features/new-year/server";
import { RequestError, readJson, requestError } from "@/lib/serverAuth";

export const dynamic = "force-dynamic";
async function handle(req: Request) {
  try {
    const user = await requireAdmin();
    const url = new URL(req.url);
    if (req.method === "GET") return await adminRead(user, url.searchParams.get("photo"));
    const origin = req.headers.get("origin");
    if (
      (origin && new URL(origin).host !== req.headers.get("host")) ||
      req.headers.get("sec-fetch-site") === "cross-site"
    )
      throw new RequestError("Invalid origin.", 403);
    if (req.method === "DELETE") {
      await remove(user, url.searchParams.get("id") || "");
      return Response.json({ ok: true });
    }
    if (!req.headers.get("content-type")?.startsWith("application/json"))
      throw new RequestError("JSON required.", 415);
    return Response.json(await save(user, await readJson(req, 3700000)));
  } catch (error) {
    return requestError(error);
  }
}
export { handle as GET, handle as POST, handle as DELETE };
