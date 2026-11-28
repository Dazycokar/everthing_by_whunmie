"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CountBadge } from "./Notifications";

export interface NavItem {
  href: string;
  label: string;
  badge?: string;
  exact?: boolean;
}

export function NavLinks({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <>
      {items.map((item) => {
        const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2.5 text-[15px] font-semibold transition-colors ${
              active ? "bg-glaze text-white" : "text-ink hover:bg-glaze-soft"
            }`}
          >
            {item.label}
            {item.badge && <CountBadge k={item.badge} />}
          </Link>
        );
      })}
    </>
  );
}
