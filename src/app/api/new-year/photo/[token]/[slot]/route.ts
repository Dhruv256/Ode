import { publicPhoto } from "@/features/new-year/server";
export const dynamic = "force-dynamic";
export function GET(_: Request, { params }: { params: { token: string; slot: string } }) {
  return publicPhoto(params.token, params.slot);
}
