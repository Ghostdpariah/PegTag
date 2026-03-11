import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";

export const dynamic = "force-dynamic";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const showCohortAnalytics = process.env.ENABLE_COHORT_ANALYTICS === "true";
  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-[#fafaf9]">
      <DashboardSidebar showCohortAnalytics={showCohortAnalytics} />
      <main className="flex-1 min-w-0 overflow-auto">
        <div className="min-h-full">
          {children}
        </div>
      </main>
    </div>
  );
}
