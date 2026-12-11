"use client";

import { ViewTransition, useRef } from "react";
import Link from "next/link";
import { ArrowLeft, Download, ExternalLink, Printer } from "lucide-react";
import { SkyNetixLogoMark } from "@/components/brand/SkyNetixLogo";

export function ReportViewerClient() {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const handlePrint = () => {
    const frame = iframeRef.current;
    if (frame?.contentWindow) {
      frame.contentWindow.focus();
      frame.contentWindow.print();
    }
  };

  return (
    <ViewTransition default="none" enter="vt-fade-in" exit="vt-fade-out">
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-[1480px] flex-1 flex-col gap-3 px-3 py-3 sm:gap-4 sm:px-6 sm:py-5"
      >
        {/* Editorial Report Action Bar */}
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E4E1D8] bg-white px-4 py-3.5 shadow-[0_1px_3px_rgba(28,32,36,0.04)] sm:gap-4 sm:px-5 sm:py-4">
          <div className="flex items-start gap-3">
            <SkyNetixLogoMark size={42} className="mt-0.5 shrink-0" />
            <div>
              <h1 className="text-lg font-bold tracking-tight text-[#1C2024] sm:text-xl">
                SkyNetix Technical Report
              </h1>
              <p className="mt-0.5 text-xs text-[#5A626A] sm:text-sm">
                Complete proofs, complexity tables, pseudocode, and all 9 SVG charts synced with{" "}
                <code className="rounded bg-[#FAF9F5] px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-[11px] text-[#1C2024]">
                  benchmarks.json
                </code>
                .
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              transitionTypes={["nav-arena"]}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#CFCBBE] bg-white px-3 py-1.5 text-xs font-medium text-[#1C2024] transition-colors hover:bg-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3A7D6B]"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#5A626A]" aria-hidden="true" />
              <span>Back to Map</span>
            </Link>

            <a
              href="/report/SkyNetix_Technical_Report.html"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#CFCBBE] bg-white px-3 py-1.5 text-xs font-medium text-[#1C2024] transition-colors hover:bg-[#FAF9F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3A7D6B]"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#5A626A]" aria-hidden="true" />
              <span>Open Full Tab</span>
            </a>

            <a
              href="/report/SkyNetix_Technical_Report.pdf"
              download="SkyNetix_Technical_Report.pdf"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#E5C79B] bg-[#F9F0E1] px-3 py-1.5 text-xs font-semibold text-[#78490E] transition-colors hover:bg-[#F3E4CA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C07D28]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download PDF</span>
            </a>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#B7D7CD] bg-[#3A7D6B] px-3.5 py-1.5 text-xs font-semibold text-white shadow-[0_1px_2px_rgba(28,32,36,0.08)] transition-colors hover:bg-[#2F6A5A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3A7D6B] focus-visible:ring-offset-2"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Print / Save PDF</span>
            </button>
          </div>
        </section>

        {/* Embedded Print-Ready Document Sheet */}
        <section className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-[#DEDAD0] bg-[#FAF9F5] shadow-[0_6px_24px_rgba(28,32,36,0.05)]">
          <iframe
            ref={iframeRef}
            src="/report/SkyNetix_Technical_Report.html?embed=1"
            title="SkyNetix Autonomous Drone Fleet Technical Report"
            className="h-[72vh] min-h-[520px] w-full border-0 bg-[#FAF9F5] sm:h-[calc(100vh-205px)] sm:min-h-[760px]"
          />
        </section>
      </main>
    </ViewTransition>
  );
}
