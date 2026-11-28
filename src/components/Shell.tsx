import Link from "next/link";
import type { ReactNode } from "react";
import type { SafeUser } from "@/lib/db";
import { Logo } from "./Logo";
import { NavLinks, type NavItem } from "./NavLinks";
import { NotificationsProvider } from "./Notifications";
import { SignOut } from "./SignOut";

/** Layout shared by the client dashboard and the admin area: sidebar on desktop, scrolling tabs on mobile. */
export function Shell({
  user,
  items,
  area,
  children,
}: {
  user: SafeUser;
  items: NavItem[];
  area: "Client area" | "Admin";
  children: ReactNode;
}) {
  return (
    <NotificationsProvider>
      <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
        <aside className="border-b border-line bg-[#F0EEE7] lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between gap-3 px-5 py-4 lg:block lg:py-6">
            <Logo />
            <p className="hidden pt-6 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-mute lg:block">{area}</p>
            <div className="lg:hidden">
              <SignOut />
            </div>
          </div>
          <nav aria-label={area} className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible lg:pb-0">
            <NavLinks items={items} />
          </nav>
          <div className="absolute bottom-0 hidden w-[260px] border-t border-line p-5 lg:block">
            <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
            <p className="mb-3 truncate text-sm text-mute">{user.email}</p>
            <div className="flex items-center gap-2">
              <SignOut />
              <Link href="/shop" className="btn btn-ghost btn-sm">
                View shop
              </Link>
            </div>
          </div>
        </aside>
        <main className="min-w-0 px-5 py-8 sm:px-8 lg:px-10 lg:py-10">{children}</main>
      </div>
    </NotificationsProvider>
  );
}

export function PageHead({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <h1 className="text-3xl sm:text-4xl">{title}</h1>
      {children}
    </div>
  );
}
