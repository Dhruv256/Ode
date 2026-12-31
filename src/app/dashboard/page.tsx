import DashboardPage from "@/components/dashboard/DashboardPage";
import { localDraftOwner } from "@/lib/serverAuth";
import { requireAdmin } from "@/features/new-year/auth";
export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const ownerKey = await localDraftOwner();
  const showWishes = ownerKey !== "device" && (await requireAdmin().catch(() => null)) === ownerKey;
  return <DashboardPage key={ownerKey} ownerKey={ownerKey} showWishes={showWishes} />;
}
