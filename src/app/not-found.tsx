import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <div className="container-page grid min-h-screen place-items-center py-16 text-center">
      <div>
        <Logo />
        <h1 className="mt-10 text-4xl sm:text-5xl">That page is not here</h1>
        <p className="mt-3 text-mute">The link may be old, or the product may have been removed.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/" className="btn btn-primary">Go home</Link>
          <Link href="/shop" className="btn btn-ghost">Browse the shop</Link>
        </div>
      </div>
    </div>
  );
}
