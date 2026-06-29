import { verifySession } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
  const session = await verifySession();
  if (!session) redirect("/login");

  // Overview has been merged into profile navigation
  redirect("/dashboard/profile");
}
