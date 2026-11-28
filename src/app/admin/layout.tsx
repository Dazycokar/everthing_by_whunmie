import type { ReactNode } from "react";
import { Shell } from "@/components/Shell";
import { requireAdminPage } from "@/lib/auth";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireAdminPage();
  return (
    <Shell
      user={user}
      area="Admin"
      items={[
        { href: "/admin", label: "Overview", exact: true },
        { href: "/admin/orders", label: "Orders", badge: "attention" },
        { href: "/admin/products", label: "Products" },
        { href: "/admin/chat", label: "Messages", badge: "chat" },
        { href: "/admin/settings", label: "Store settings" },
        { href: "/admin/profile", label: "My login" },
      ]}
    >
      {children}
    </Shell>
  );
}
