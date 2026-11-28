import type { Metadata } from "next";
import { PageHead } from "@/components/Shell";
import { ProfileForm } from "@/components/ProfileForm";
import { requireAdminPage } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My login" };

export default async function AdminProfile() {
  const user = await requireAdminPage();
  return (
    <>
      <PageHead title="My login" />
      <ProfileForm user={{ name: user.name, email: user.email, phone: user.phone, address: user.address }} showAddress={false} />
    </>
  );
}
