import type { Metadata } from "next";
import { MissionNavbar } from "@/components/nav/MissionNavbar";
import { ReportViewerClient } from "@/components/report/ReportViewerClient";

export const metadata: Metadata = {
  title: "Technical Report — SkyNetix",
  description:
    "Printable A4 Technical Report with proofs, recurrences, pseudocode, complexity tables, and empirical benchmarks.",
};

export default function ReportPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <MissionNavbar activePage="report" />
      <ReportViewerClient />
    </div>
  );
}
