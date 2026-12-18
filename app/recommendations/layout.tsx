import type { Metadata } from "next";

export const metadata: Metadata = { title: "For you" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
