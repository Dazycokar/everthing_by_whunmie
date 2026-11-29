"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { Category, Tone } from "@/lib/db";
import { categoryLabel, naira } from "@/lib/format";
import { ICON_NAMES, ProductArt } from "./Art";

export interface ProductFormValues {
  id?: string;
  name: string;
  category: Category;
  description: string;
  price: number;
  stock: number;
  tone: Tone;
  icon: string;
  image?: string;
  images?: string[];
  featured: boolean;
  active: boolean;
}

const tones: { value: Tone; label: string }[] = [
  { value: "glaze", label: "Blue" },
  { value: "deep", label: "Navy" },
  { value: "marigold", label: "Marigold" },
  { value: "porcelain", label: "Pale blue" },
  { value: "sky", label: "Sky" },
];

export const emptyProduct: ProductFormValues = {
  name: "",
  category: "kitchen",
  description: "",
  price: 0,
  stock: 1,
  tone: "glaze",
  icon: "pot",
  featured: false,
  active: true,
};

export function ProductForm({ initial }: { initial: ProductFormValues }) {
  const router = useRouter();
  const [v, setV] = useState(() => ({
    ...initial,
    images: initial.images ?? (initial.image ? [initial.image] : []),
  }));
  const [price, setPrice] = useState(initial.price ? String(initial.price) : "");
  const [stock, setStock] = useState(String(initial.stock));
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const isEdit = !!initial.id;

  const set = <K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) => setV((p) => ({ ...p, [key]: value }));

  async function upload(files: File[]) {
    setUploading(true);
    setError("");
    try {
      for (const file of files) {
        const signedResponse = await fetch("/api/admin/upload/sign", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fileName: file.name }),
        });
        const signedData = await signedResponse.json().catch(() => ({}));
        if (!signedResponse.ok) {
          setError(signedData.error ?? `Could not prepare ${file.name} for upload.`);
          break;
        }
        let name: string;
        if (signedData.signedUrl) {
          const uploaded = await fetch(signedData.signedUrl, {
            method: "PUT",
            headers: { "Content-Type": file.type },
            body: file,
          });
          if (!uploaded.ok) {
            setError(`Could not upload ${file.name}. Check the Storage file-size setting and try again.`);
            break;
          }
          name = signedData.name;
        } else {
          const form = new FormData();
          form.append("file", file);
          const response = await fetch("/api/admin/upload", { method: "POST", body: form });
          const data = await response.json().catch(() => ({}));
          if (!response.ok) {
            setError(data.error ?? `Could not upload ${file.name}.`);
            break;
          }
          name = data.name;
        }
        setV((previous) => {
          const images = [...(previous.images ?? []), name];
          return { ...previous, images, image: images[0] };
        });
      }
    } catch {
      setError("The image could not be uploaded. Check your connection and try again.");
    } finally {
      setUploading(false);
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const payload = { ...v, price: Number(price), stock: Number(stock), image: v.images?.[0] ?? null, images: v.images ?? [] };
    const res = await fetch(isEdit ? `/api/admin/products/${initial.id}` : "/api/admin/products", {
      method: isEdit ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? "The product could not be saved.");
      setBusy(false);
      return;
    }
    router.push("/admin/products");
    router.refresh();
  }

  async function remove() {
    setBusy(true);
    const res = await fetch(`/api/admin/products/${initial.id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "The product could not be removed.");
      setBusy(false);
      return;
    }
    router.push("/admin/products");
    router.refresh();
  }

  return (
    <form onSubmit={save} className="grid items-start gap-8 xl:grid-cols-[1fr_320px]">
      <div className="panel space-y-5 p-6 sm:p-7">
        <div>
          <label htmlFor="name" className="label">Product name</label>
          <input id="name" value={v.name} onChange={(e) => set("name", e.target.value)} required maxLength={100} className="input" />
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          <div>
            <label htmlFor="category" className="label">Category</label>
            <select id="category" value={v.category} onChange={(e) => set("category", e.target.value as Category)} className="input">
              {(Object.keys(categoryLabel) as Category[]).map((c) => (
                <option key={c} value={c}>{categoryLabel[c]}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="price" className="label">Price (₦)</label>
            <input id="price" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ""))} required className="input" />
          </div>
          <div>
            <label htmlFor="stock" className="label">In stock</label>
            <input id="stock" inputMode="numeric" value={stock} onChange={(e) => setStock(e.target.value.replace(/[^\d]/g, ""))} required className="input" />
          </div>
        </div>
        <div>
          <label htmlFor="description" className="label">Description</label>
          <textarea id="description" rows={5} value={v.description} onChange={(e) => set("description", e.target.value)} maxLength={1000} className="input" />
          <p className="hint">Say what it does, its size or power, and what comes in the box.</p>
        </div>

        <fieldset className="space-y-4 border-t border-line pt-5">
          <legend className="font-display text-lg font-bold text-deep">Pictures</legend>
          <div>
            <label htmlFor="images" className="label">Upload photos</label>
            <input
              id="images"
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              disabled={uploading}
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []);
                if (files.length) void upload(files);
                e.currentTarget.value = "";
              }}
              className="input file:mr-3 file:rounded-md file:border-0 file:bg-glaze-soft file:px-3 file:py-1.5 file:font-semibold file:text-glaze"
            />
            <p className="hint">{uploading ? "Uploading photos…" : "Select one or more JPG, PNG or WebP photos."}</p>
          </div>
          {!!v.images?.length && (
            <ul className="flex flex-wrap gap-3">
              {v.images.map((image, index) => (
                <li key={image} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/files/${image}`} alt={`Product photo ${index + 1}`} className="h-20 w-20 rounded-md object-cover" />
                  <button
                    type="button"
                    className="mt-1 block text-xs font-semibold text-bad hover:underline"
                    onClick={() => {
                      const images = v.images?.filter((candidate) => candidate !== image) ?? [];
                      setV((previous) => ({ ...previous, images, image: images[0] }));
                    }}
                  >
                    Remove {index + 1}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {!v.images?.length && (
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="tone" className="label">Tile colour</label>
                <select id="tone" value={v.tone} onChange={(e) => set("tone", e.target.value as Tone)} className="input">
                  {tones.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="icon" className="label">Tile icon</label>
                <select id="icon" value={v.icon} onChange={(e) => set("icon", e.target.value)} className="input">
                  {ICON_NAMES.map((n) => <option key={n} value={n}>{n[0].toUpperCase() + n.slice(1)}</option>)}
                </select>
              </div>
              <p className="hint sm:col-span-2">Until you upload a photo, the product shows as a coloured tile with this icon.</p>
            </div>
          )}
        </fieldset>

        <fieldset className="flex flex-wrap gap-6 border-t border-line pt-5">
          <legend className="sr-only">Visibility</legend>
          <label className="flex items-center gap-2 text-[15px] font-semibold">
            <input type="checkbox" checked={v.active} onChange={(e) => set("active", e.target.checked)} className="h-4 w-4 accent-[#1F3FBF]" />
            Show in the shop
          </label>
          <label className="flex items-center gap-2 text-[15px] font-semibold">
            <input type="checkbox" checked={v.featured} onChange={(e) => set("featured", e.target.checked)} className="h-4 w-4 accent-[#1F3FBF]" />
            Feature on the home page
          </label>
        </fieldset>

        {error && <p role="alert" className="rounded-lg bg-bad-soft px-3.5 py-2.5 text-sm font-semibold text-bad">{error}</p>}

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="btn btn-primary" disabled={busy || uploading}>{busy ? "Saving…" : isEdit ? "Save changes" : "Add product"}</button>
          <button type="button" className="btn btn-ghost" onClick={() => router.push("/admin/products")} disabled={busy}>Cancel</button>
          {isEdit && !confirmDelete && (
            <button type="button" className="btn btn-danger ml-auto" onClick={() => setConfirmDelete(true)} disabled={busy}>Delete</button>
          )}
          {isEdit && confirmDelete && (
            <span className="ml-auto flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold">Delete this product?</span>
              <button type="button" className="btn btn-danger btn-sm" onClick={remove} disabled={busy}>Yes, delete</button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmDelete(false)}>Keep</button>
            </span>
          )}
        </div>
        {isEdit && <p className="hint">Products that are already in an order are hidden instead of deleted, so order history stays complete.</p>}
      </div>

      <aside className="panel p-5 xl:sticky xl:top-8">
        <p className="mb-3 text-sm font-semibold text-mute">How it looks in the shop</p>
        <ProductArt product={{ name: v.name || "Product", tone: v.tone, icon: v.icon, image: v.images?.[0] }} />
        <p className="mt-3 font-semibold text-ink">{v.name || "Product name"}</p>
        <p className="text-sm text-mute">{categoryLabel[v.category]}</p>
        <p className="font-display text-lg font-bold text-deep">{naira(Number(price) || 0)}</p>
      </aside>
    </form>
  );
}
