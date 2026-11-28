import type { Category, Tone } from "./db";

export interface SeedProduct {
  slug: string;
  name: string;
  category: Category;
  description: string;
  price: number;
  stock: number;
  tone: Tone;
  icon: string;
  featured: boolean;
}

/** Sample catalogue created by `npm run db:seed`. Edit or delete these from the admin area. */
export const seedProducts: SeedProduct[] = [
  { slug: "aeria-air-fryer-5-5l", name: "Aeria 5.5L Air Fryer", category: "kitchen", price: 68000, stock: 12, tone: "glaze", icon: "fryer", featured: true,
    description: "Crisp chips, chicken and plantain with a spoonful of oil. Digital panel, 8 presets and a dishwasher-safe basket." },
  { slug: "glassline-electric-kettle", name: "Glassline Electric Kettle 1.8L", category: "kitchen", price: 14500, stock: 30, tone: "porcelain", icon: "kettle", featured: true,
    description: "Borosilicate glass body with a blue boil light. Auto shut-off and boil-dry protection." },
  { slug: "vortex-countertop-blender", name: "Vortex Countertop Blender", category: "kitchen", price: 38500, stock: 15, tone: "deep", icon: "blender", featured: true,
    description: "1.5L jar, 1000W motor and stainless blades for smoothies, soups and pepper blends." },
  { slug: "hearth-microwave-25l", name: "Hearth Microwave 25L", category: "kitchen", price: 112000, stock: 6, tone: "sky", icon: "microwave", featured: false,
    description: "25L cavity with grill function, child lock and 10 power levels." },
  { slug: "steam-and-stay-rice-cooker", name: "Steam & Stay Rice Cooker 1.8L", category: "kitchen", price: 32000, stock: 18, tone: "marigold", icon: "pot", featured: false,
    description: "Cooks jollof, white rice and beans, then keeps it warm. Non-stick inner pot with steaming tray." },
  { slug: "twin-slot-toaster", name: "Twin-Slot Toaster", category: "kitchen", price: 18500, stock: 20, tone: "glaze", icon: "toaster", featured: false,
    description: "Seven browning levels with bagel and defrost settings. Slide-out crumb tray." },
  { slug: "breeze-standing-fan-18", name: 'Breeze Standing Fan 18"', category: "appliances", price: 36000, stock: 14, tone: "sky", icon: "fan", featured: true,
    description: "Three speeds, 90° oscillation and a height-adjustable stand. Quiet enough for the bedroom." },
  { slug: "dustaway-bagless-vacuum", name: "Dustaway Bagless Vacuum", category: "appliances", price: 54000, stock: 8, tone: "deep", icon: "vacuum", featured: false,
    description: "Strong suction with a washable HEPA filter and a crevice tool for stairs and sofas." },
  { slug: "glide-steam-iron", name: "Glide Steam Iron", category: "appliances", price: 12500, stock: 25, tone: "porcelain", icon: "iron", featured: false,
    description: "Ceramic soleplate, steam burst and anti-drip. Heats up in under a minute." },
  { slug: "hand-glazed-vase-set", name: "Hand-glazed Ceramic Vase Set", category: "decor", price: 19500, stock: 10, tone: "marigold", icon: "vase", featured: true,
    description: "Three vases in graduated heights with a reactive blue glaze. Each one is slightly different." },
  { slug: "arched-wall-mirror", name: "Arched Wall Mirror", category: "decor", price: 46000, stock: 5, tone: "porcelain", icon: "mirror", featured: true,
    description: "60 × 90 cm mirror in a slim matte frame. Hangs portrait or leans on the floor." },
  { slug: "linen-throw-pillow-set", name: "Linen Throw Pillow, set of 2", category: "decor", price: 17000, stock: 16, tone: "sky", icon: "pillow", featured: false,
    description: "45 × 45 cm washed linen covers with feather-feel inserts and hidden zips." },
  { slug: "stem-table-lamp", name: "Stem Table Lamp", category: "decor", price: 26500, stock: 9, tone: "deep", icon: "lamp", featured: false,
    description: "Fabric shade on a brushed metal stem. Warm light, inline switch, E27 bulb not included." },
  { slug: "gallery-frame-40", name: "Gallery Frame, 40 × 40 cm", category: "decor", price: 9500, stock: 28, tone: "glaze", icon: "frame", featured: false,
    description: "Solid frame with a mount for a 25 × 25 cm print. Wall hooks included." },
  { slug: "soy-candle-trio", name: "Soy Candle Trio", category: "decor", price: 12000, stock: 22, tone: "marigold", icon: "candle", featured: false,
    description: "Three hand-poured candles in lidded jars. About 35 hours each." },
  { slug: "woven-table-runner", name: "Woven Table Runner", category: "decor", price: 8500, stock: 24, tone: "porcelain", icon: "runner", featured: false,
    description: "180 cm cotton runner with a fringed edge. Machine washable." },
];
