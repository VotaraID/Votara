import { verifySession } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function OrganizerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await verifySession();
  if (!session || session.role !== "organizer") {
    redirect("/login");
  }

  return <>{children}</>;
}
