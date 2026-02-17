export default function VerifyLoading() {
  return (
    <main className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-md animate-pulse">
        <div className="h-48 bg-slate-200 rounded-2xl mb-6" />
        <div className="h-14 bg-slate-200 rounded-xl mb-4" />
        <div className="h-4 w-3/4 bg-slate-200 rounded mx-auto" />
      </div>
    </main>
  );
}
