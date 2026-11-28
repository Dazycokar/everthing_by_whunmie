import Link from "next/link";
import { Tile } from "@/components/Art";
import { ProductCard } from "@/components/ProductCard";
import { listFeatured, listShopProducts } from "@/lib/data/products";
import type { Category, Tone } from "@/lib/db";

export const dynamic = "force-dynamic";

const wall: [Tone, string][][] = [
  [["glaze", "kettle"], ["marigold", "vase"], ["deep", "blender"], ["sky", "lamp"]],
  [["porcelain", "fan"], ["glaze", "mirror"], ["marigold", "toaster"], ["deep", "pillow"], ["sky", "microwave"]],
  [["sky", "candle"], ["deep", "frame"], ["porcelain", "fryer"], ["glaze", "iron"]],
];

const rooms: { category: Category; href: string; title: string; text: string; tone: Tone; icon: string }[] = [
  { category: "kitchen", href: "/shop?category=kitchen", title: "Kitchen appliances", text: "Air fryers, blenders, kettles and cookers.", tone: "glaze", icon: "fryer" },
  { category: "appliances", href: "/shop?category=appliances", title: "Home appliances", text: "Fans, vacuums and irons for everyday jobs.", tone: "deep", icon: "fan" },
  { category: "decor", href: "/shop?category=decor", title: "Home decor", text: "Vases, mirrors, lamps and soft furnishings.", tone: "marigold", icon: "vase" },
];

const steps = [
  { title: "Choose and order", text: "Add products to your cart and check out with your delivery details." },
  { title: "Whunmie accepts", text: "Your dashboard shows the order as accepted once she has checked it." },
  { title: "Pay by bank transfer", text: "Send the total to the account on the payment page, then tell us you have paid." },
  { title: "Payment approved", text: "When Whunmie confirms the money, your order page shows Payment approved and delivery follows." },
];

export default async function HomePage() {
  const [featured, kitchen, appliances, decor] = await Promise.all([
    listFeatured(8),
    listShopProducts({ category: "kitchen", limit: 4 }),
    listShopProducts({ category: "appliances", limit: 4 }),
    listShopProducts({ category: "decor", limit: 4 }),
  ]);
  const productsByCategory = { kitchen, appliances, decor };

  return (
    <>
      <section className="container-page grid items-center gap-12 pb-16 pt-12 lg:grid-cols-[1.05fr_1fr] lg:pb-24 lg:pt-20">
        <div>
          <h1 className="text-[2.6rem] font-extrabold leading-[1.03] sm:text-6xl lg:text-[4.25rem]">
            Appliances that work hard. Decor that finishes the room.
          </h1>
          <p className="mt-6 max-w-lg text-lg text-mute">
            Everything by Whunmie sells kitchen appliances, home appliances and home decor. Order online, pay by bank transfer, and message Whunmie directly if you need help choosing.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/shop" className="btn btn-primary">Shop the collection</Link>
            <Link href="/signup" className="btn btn-ghost">Create an account</Link>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl" aria-hidden="true">
          <div className="flex flex-col gap-2">
            {wall.map((row, r) => (
              <div key={r} className={`flex gap-2 ${r === 1 ? "-translate-x-[12.5%]" : ""}`}>
                {row.map(([tone, icon], i) => (
                  <Tile
                    key={icon}
                    tone={tone}
                    icon={icon}
                    className="settle w-[calc(25%-6px)] shrink-0"
                    style={{ animationDelay: `${(r * 4 + i) * 45}ms` }}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page pb-16">
        <h2 className="mb-6 text-2xl sm:text-3xl">Shop by room</h2>
        <div className="grid gap-5 sm:grid-cols-3">
          {rooms.map((r) => (
            <Link key={r.href} href={r.href} className="group flex items-center gap-4 rounded-xl border border-line bg-white p-4 transition-colors hover:border-glaze">
              <Tile tone={r.tone} icon={r.icon} className="w-20 shrink-0" />
              <div>
                <h3 className="font-sans text-[17px] font-semibold tracking-normal text-ink group-hover:text-glaze">{r.title}</h3>
                <p className="text-sm text-mute">{r.text}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {rooms.map((room) => {
        const products = productsByCategory[room.category];
        if (products.length === 0) return null;
        return (
          <section key={room.category} className="container-page pb-20">
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.12em] text-glaze">Shop the collection</p>
                <h2 className="mt-1 text-2xl sm:text-3xl">{room.title}</h2>
              </div>
              <Link href={room.href} className="shrink-0 text-[15px] font-semibold text-glaze hover:underline">View all</Link>
            </div>
            <div className="grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-4">
              {products.map((product) => <ProductCard key={product.id} product={product} />)}
            </div>
          </section>
        );
      })}

      {featured.length > 0 && (
        <section className="container-page pb-20">
          <div className="mb-6 flex items-end justify-between gap-4">
            <h2 className="text-2xl sm:text-3xl">Picks from Whunmie</h2>
            <Link href="/shop" className="text-[15px] font-semibold text-glaze hover:underline">See everything</Link>
          </div>
          <div className="grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-4">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      <section className="bg-white py-16">
        <div className="container-page">
          <h2 className="max-w-xl text-2xl sm:text-3xl">How ordering works</h2>
          <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <li key={s.title} className="flex gap-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-glaze-soft font-display text-lg font-bold text-glaze">{i + 1}</span>
                <div>
                  <h3 className="font-sans text-[16px] font-semibold tracking-normal text-ink">{s.title}</h3>
                  <p className="mt-1 text-[15px] text-mute">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-page pt-16">
        <div className="flex flex-col items-start justify-between gap-6 rounded-xl bg-glaze p-8 text-white sm:flex-row sm:items-center sm:p-10">
          <div>
            <h2 className="text-2xl text-white sm:text-3xl">Not sure which one to get?</h2>
            <p className="mt-2 max-w-md text-glaze-sky">Create a free account and message Whunmie. She will help you pick the right size, power and finish.</p>
          </div>
          <Link href="/dashboard/chat" className="btn btn-marigold shrink-0">Message Whunmie</Link>
        </div>
      </section>
    </>
  );
}
