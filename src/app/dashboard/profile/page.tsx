import type { Metadata } from "next";
import { PageHead } from "@/components/Shell";
import { ProfileForm } from "@/components/ProfileForm";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await requireUser("/dashboard/profile");
  return (
    <>
      <PageHead title="Your profile" />
      <ProfileForm user={{ name: user.name, email: user.email, phone: user.phone, address: user.address }} showAddress />
    </>
  );
}
