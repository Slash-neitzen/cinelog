import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { SettingsForm } from "@/components/profile/settings-form";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const session = await getSession();
  if (!session || !session.profile) redirect("/login?redirectTo=/settings");

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="text-2xl font-bold text-white">Settings</h1>
      <p className="mt-1 text-sm text-muted">Update your public profile.</p>
      <SettingsForm profile={session.profile} />
    </div>
  );
}
