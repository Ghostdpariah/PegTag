import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";

export const dynamic = "force-dynamic";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-mesh">
      <DashboardSidebar />
      <main className="flex-1 min-w-0 overflow-auto relative">
        <div className="absolute inset-0 bg-grid-subtle pointer-events-none" />
        <div className="relative min-h-full">
          {children}
        </div>
      </main>
    </div>
  );
}
