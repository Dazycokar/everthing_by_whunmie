import Link from "next/link";
import { getSession } from "@/lib/auth";
import { CartLink } from "./CartLink";
import { Logo } from "./Logo";

const links = [
  { href: "/shop", label: "All products" },
  { href: "/shop?category=kitchen", label: "Kitchen" },
  { href: "/shop?category=appliances", label: "Home appliances" },
  { href: "/shop?category=decor", label: "Decor" },
];

export async function SiteHeader() {
  const user = await getSession();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-porcelain/95 backdrop-blur">
      <div className="container-page flex items-center justify-between gap-4 py-4">
        <Logo />
        <nav aria-label="Shop" className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-sm px-3 py-2 text-[14px] font-medium text-ink transition-colors hover:text-glaze">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1.5">
          <CartLink />
          {user ? (
            <Link href={user.role === "admin" ? "/admin" : "/dashboard"} className="btn btn-primary btn-sm">
              {user.role === "admin" ? "Admin" : "My account"}
            </Link>
          ) : (
            <>
              <Link href="/login" className="hidden rounded-lg px-3 py-2 text-[15px] font-semibold text-ink hover:bg-glaze-soft sm:inline-block">
                Log in
              </Link>
              <Link href="/signup" className="btn btn-primary btn-sm">
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
      <nav aria-label="Shop categories" className="container-page flex gap-1 overflow-x-auto pb-2 md:hidden">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="whitespace-nowrap rounded-sm border border-line bg-white px-3.5 py-1.5 text-sm font-medium text-ink">
            {l.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
