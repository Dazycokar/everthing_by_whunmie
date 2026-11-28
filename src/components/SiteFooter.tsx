import Link from "next/link";
import { readSettings } from "@/lib/data/settings";
import { Logo } from "./Logo";

export async function SiteFooter() {
  const settings = await readSettings();
  return (
    <footer className="mt-24 bg-deep text-glaze-sky">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-sm text-[15px] leading-relaxed">
            Kitchen and home appliances, and the decor that finishes a room. Order online, pay by bank transfer, and message Whunmie directly if you need help.
          </p>
        </div>
        <div>
          <h2 className="mb-3 font-display text-base text-white">Shop</h2>
          <ul className="space-y-2 text-[15px]">
            <li><Link href="/shop?category=kitchen" className="hover:text-white">Kitchen appliances</Link></li>
            <li><Link href="/shop?category=appliances" className="hover:text-white">Home appliances</Link></li>
            <li><Link href="/shop?category=decor" className="hover:text-white">Home decor</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-3 font-display text-base text-white">Your account</h2>
          <ul className="space-y-2 text-[15px]">
            <li><Link href="/login" className="hover:text-white">Log in</Link></li>
            <li><Link href="/signup" className="hover:text-white">Create an account</Link></li>
            <li><Link href="/dashboard/chat" className="hover:text-white">Message Whunmie</Link></li>
            {settings.phone && <li>Call {settings.phone}</li>}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-sm">© {new Date().getFullYear()} {settings.storeName}</div>
    </footer>
  );
}
