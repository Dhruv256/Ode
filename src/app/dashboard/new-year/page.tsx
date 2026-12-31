import { SignOutButton } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/features/new-year/auth";
import { RequestError } from "@/lib/serverAuth";
import Dashboard from "@/features/new-year/Dashboard";

export const dynamic = "force-dynamic";
export const metadata = { title: "New Year Wishes · Ode", robots: { index: false, follow: false } };

export default async function Wishes() {
  try {
    const owner = await requireAdmin();
    return <Dashboard key={owner} owner={owner} />;
  } catch (error) {
    if (error instanceof RequestError && error.status === 401)
      redirect("/sign-in?redirect_url=%2Fdashboard%2Fnew-year");
    return (
      <main className="p-10">
        <h1>New Year Wishes · Private studio</h1>
        {error instanceof RequestError && error.status === 403 ? (
          <SignOutButton redirectUrl="/dashboard/new-year">
            <button className="underline">Sign out to switch Google accounts</button>
          </SignOutButton>
        ) : <a className="underline" href="/dashboard/new-year">Couldn’t check access. Retry</a>}
        <p><a href="/dashboard">Back to dashboard</a></p>
      </main>
    );
  }
}
