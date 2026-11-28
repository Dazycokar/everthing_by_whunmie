import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { Shell } from "@/components/Shell";
import { requireUser } from "@/lib/auth";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const user = await requireUser("/dashboard");
  if (user.role === "admin") redirect("/admin");
  return (
    <Shell
      user={user}
      area="Client area"
      items={[
        { href: "/dashboard", label: "Overview", exact: true },
        { href: "/dashboard/orders", label: "My orders", badge: "toPay" },
        { href: "/dashboard/chat", label: "Messages", badge: "chat" },
        { href: "/dashboard/profile", label: "Profile" },
      ]}
    >
      {children}
    </Shell>
  );
}
