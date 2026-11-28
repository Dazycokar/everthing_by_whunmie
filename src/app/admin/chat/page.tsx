import type { Metadata } from "next";
import { AdminChat } from "@/components/AdminChat";
import { PageHead } from "@/components/Shell";
import { requireAdminPage } from "@/lib/auth";
import { getClient } from "@/lib/data/users";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Messages" };

export default async function AdminChatPage({ searchParams }: { searchParams: Promise<{ user?: string }> }) {
  await requireAdminPage();
  const { user } = await searchParams;
  const target = user ? await getClient(user) : null;

  return (
    <>
      <PageHead title="Messages" />
      <AdminChat initial={target ? { id: target.id, name: target.name, email: target.email } : undefined} />
    </>
  );
}
