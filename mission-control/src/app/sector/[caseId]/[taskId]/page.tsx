import { Suspense, ViewTransition } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Task11Arena } from "@/components/case1/Task11Arena";
import { Task12Arena } from "@/components/case1/Task12Arena";
import { Task13Arena } from "@/components/case1/Task13Arena";
import { Task14Arena } from "@/components/case1/Task14Arena";
import { Task21Arena } from "@/components/case2/Task21Arena";
import { Task22Arena } from "@/components/case2/Task22Arena";
import { Task23Arena } from "@/components/case2/Task23Arena";
import { Task24Arena } from "@/components/case2/Task24Arena";
import { Task31Arena } from "@/components/case3/Task31Arena";
import { Task32Arena } from "@/components/case3/Task32Arena";
import { Task33Arena } from "@/components/case3/Task33Arena";
import { Task34Arena } from "@/components/case3/Task34Arena";
import { Task41Arena } from "@/components/case4/Task41Arena";
import { Task42Arena } from "@/components/case4/Task42Arena";
import { Task43Arena } from "@/components/case4/Task43Arena";
import { MissionNavbar } from "@/components/nav/MissionNavbar";
import { SegmentedLinks } from "@/components/ui/SegmentedControl";
import {
  CASE_PALETTE,
  SKYNETIX_SECTORS,
  getSector,
  getTaskCatalog,
} from "@/data/catalog";

interface SectorTaskPageProps {
  params: Promise<{ caseId: string; taskId: string }>;
}

export function generateStaticParams() {
  return SKYNETIX_SECTORS.flatMap((sector) =>
    sector.tasks.map((task) => ({
      caseId: String(sector.caseId),
      taskId: task.taskId,
    }))
  );
}

async function SectorTaskContent({
  params,
}: {
  params: Promise<{ caseId: string; taskId: string }>;
}) {
  const { caseId: caseIdRaw, taskId } = await params;
  const caseId = Number(caseIdRaw);
  const sector = getSector(caseId);
  const task = getTaskCatalog(caseId, taskId);

  if (!sector || !task) {
    notFound();
  }

  const pal = CASE_PALETTE[caseId] ?? CASE_PALETTE[1];

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F5F0] text-[#1C2024]">
      <MissionNavbar activeCaseId={caseId} />

      {/* Clean inline segmented task bar inside workspace width */}
      <div className="mx-auto w-full max-w-[1480px] px-4 pt-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              transitionTypes={["nav-arena"]}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[#E4E1D8] bg-white px-2.5 py-1 text-xs font-medium text-[#5A626A] transition-colors hover:border-[#CFCBBE] hover:text-[#1C2024] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3A7D6B]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All Cases
            </Link>
            <span style={{ color: pal.ink }} className="text-xs font-semibold">
              {sector.sectorCode}: {sector.name}
            </span>
          </div>

          <SegmentedLinks
            layoutId={`case-${caseId}-tasks`}
            ariaLabel={`${sector.name} Tasks`}
            activeId={taskId}
            items={sector.tasks.map((t) => ({
              id: t.taskId,
              href: `/sector/${caseId}/${t.taskId}`,
              transitionTypes: ["nav-arena"],
              label: (
                <>
                  <span
                    style={t.taskId === taskId ? { color: pal.accent } : undefined}
                    className="font-[family-name:var(--font-mono)] text-[10px]"
                  >
                    {t.code}
                  </span>
                  <span className="hidden sm:inline">{t.title}</span>
                </>
              ),
            }))}
          />
        </div>
      </div>

      {/* Interactive Arena Router */}
      <ViewTransition default="none" enter="vt-fade-in" exit="vt-fade-out">
        <main id="main-content" className="flex flex-1 flex-col">
          {caseId === 1 && taskId === "1-1" && <Task11Arena />}
          {caseId === 1 && taskId === "1-2" && <Task12Arena />}
          {caseId === 1 && taskId === "1-3" && <Task13Arena />}
          {caseId === 1 && taskId === "1-4" && <Task14Arena />}

          {caseId === 2 && taskId === "2-1" && <Task21Arena />}
          {caseId === 2 && taskId === "2-2" && <Task22Arena />}
          {caseId === 2 && taskId === "2-3" && <Task23Arena />}
          {caseId === 2 && taskId === "2-4" && <Task24Arena />}

          {caseId === 3 && taskId === "3-1" && <Task31Arena />}
          {caseId === 3 && taskId === "3-2" && <Task32Arena />}
          {caseId === 3 && taskId === "3-3" && <Task33Arena />}
          {caseId === 3 && taskId === "3-4" && <Task34Arena />}

          {caseId === 4 && taskId === "4-1" && <Task41Arena />}
          {caseId === 4 && taskId === "4-2" && <Task42Arena />}
          {caseId === 4 && taskId === "4-3" && <Task43Arena />}
        </main>
      </ViewTransition>
    </div>
  );
}

export default function SectorTaskPage({ params }: SectorTaskPageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F6F5F0] font-mono text-xs text-[#5A626A]">
          Loading task…
        </div>
      }
    >
      <SectorTaskContent params={params} />
    </Suspense>
  );
}
