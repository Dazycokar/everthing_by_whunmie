import type { Metadata } from "next";
import { PageHead } from "@/components/Shell";
import { SettingsForm } from "@/components/SettingsForm";
import { requireAdminPage } from "@/lib/auth";
import { readSettings } from "@/lib/data/settings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Store settings" };

export default async function SettingsPage() {
  await requireAdminPage();
  const { adminLastSeen: _seen, ...settings } = await readSettings();
  return (
    <>
      <PageHead title="Store settings" />
      <SettingsForm settings={settings} />
    </>
  );
}
