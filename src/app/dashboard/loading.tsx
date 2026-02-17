export default function DashboardLoading() {
  return (
    <div className="container mx-auto px-4 py-8 animate-pulse">
      <div className="h-8 w-48 bg-slate-200 rounded-lg mb-6" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 bg-slate-100 rounded-2xl" />
        ))}
      </div>
      <div className="flex gap-3 mb-6">
        <div className="h-12 flex-1 bg-slate-100 rounded-xl" />
        <div className="h-12 w-24 bg-slate-100 rounded-xl" />
        <div className="h-12 w-24 bg-slate-100 rounded-xl" />
      </div>
      <div className="space-y-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 bg-slate-100 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
