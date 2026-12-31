import { getGreeting, resolveWishToken } from "@/features/new-year/server";
import { nameSlug, wishPath } from "@/features/new-year/links";
import Experience from "@/features/new-year/Experience";
import { notFound, redirect } from "next/navigation";
export const dynamic = "force-dynamic";
export const preferredRegion = "nrt1";
export const metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://")
      ? process.env.NEXT_PUBLIC_APP_URL
      : "https://ode-flame.vercel.app",
  ),
  title: "New Year Wishes · A 2027 surprise",
  description: "A New Year update from Dhruv is waiting for you.",
  openGraph: {
    title: "Your 2027 update is ready!",
    description: "Open your personal New Year surprise from Dhruv.",
    images: [{ url: "/new-year/cover?v=2", width: 1200, height: 630, alt: "New Year Wishes 2027" }],
  },
};
export default async function Page({ params, searchParams }: {
  params: { id: string };
  searchParams: { k?: string | string[] };
}) {
  const token = await resolveWishToken(params.id, searchParams.k);
  if (!token) notFound();
  const wish = await getGreeting(token);
  if (!wish) notFound();
  if (!searchParams.k || params.id !== nameSlug(wish.name)) redirect(wishPath(wish.name, token));
  return <Experience wish={wish} />;
}
