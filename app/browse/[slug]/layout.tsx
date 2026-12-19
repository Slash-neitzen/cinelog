import { notFound } from "next/navigation";
import { getChart } from "@/lib/browse/charts";

/** Checked here, before the loading screen streams, so an unknown chart gets a real 404. */
export default function ChartLayout({ params, children }: { params: { slug: string }; children: React.ReactNode }) {
  if (!getChart(params.slug)) notFound();
  return children;
}
