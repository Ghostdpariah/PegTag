export default function CreateLoading() {
  return (
    <div className="container mx-auto px-4 py-8 max-w-xl animate-pulse">
      <div className="mb-6 lg:mb-8">
        <div className="h-9 w-64 bg-slate-200 rounded-lg mb-2" />
        <div className="h-4 w-48 bg-slate-100 rounded" />
      </div>
      <div className="space-y-6">
        <div className="h-12 bg-slate-100 rounded-2xl" />
        <div className="h-48 bg-slate-100 rounded-2xl" />
        <div className="h-32 bg-slate-100 rounded-2xl" />
        <div className="h-12 bg-slate-100 rounded-2xl w-32" />
      </div>
    </div>
  );
}
