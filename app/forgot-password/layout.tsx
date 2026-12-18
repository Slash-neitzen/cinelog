import type { Metadata } from "next";
import { AuthFrame } from "@/components/auth/auth-frame";

export const metadata: Metadata = { title: "Forgot password" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AuthFrame>{children}</AuthFrame>;
}
