import { publicPhoto } from "@/features/new-year/server";
export const dynamic = "force-dynamic";
// Run the access check and private Storage read near Ode's Tokyo database.
export const preferredRegion = "nrt1";
export function GET(_: Request, { params }: { params: { token: string; slot: string } }) {
  return publicPhoto(params.token, params.slot);
}
