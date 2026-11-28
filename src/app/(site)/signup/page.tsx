import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Create an account" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const user = await getSession();
  if (user) redirect(user.role === "admin" ? "/admin" : "/dashboard");
  return (
    <div className="container-page py-14 sm:py-20">
      <AuthForm mode="signup" next={next} />
    </div>
  );
}
