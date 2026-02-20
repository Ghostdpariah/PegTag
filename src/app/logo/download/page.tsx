import Link from "next/link";

export default function LogoDownloadPage() {
  const base = process.env.NEXT_PUBLIC_APP_URL || "";
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8 bg-slate-50">
      <h1 className="text-2xl font-bold text-slate-900 mb-2">PegTag logo</h1>
      <p className="text-slate-600 mb-8 text-center max-w-md">
        Same logo as on the website: tag icon + “PegTag” text. Download for print, social, or assets.
      </p>
      <div className="flex flex-wrap justify-center gap-4">
        <a
          href={`${base}/logo`}
          download="pegtag-logo.png"
          className="inline-flex items-center justify-center rounded-xl bg-orange-600 text-white font-semibold px-6 py-3 hover:bg-orange-700"
        >
          Download PNG
        </a>
        <a
          href={`${base}/logo/jpg`}
          download="pegtag-logo.jpg"
          className="inline-flex items-center justify-center rounded-xl border-2 border-slate-300 text-slate-800 font-semibold px-6 py-3 hover:bg-slate-100"
        >
          Download JPG
        </a>
        <a
          href="/logo/pegtag-logo.svg"
          download="pegtag-logo.svg"
          className="inline-flex items-center justify-center rounded-xl border-2 border-slate-300 text-slate-800 font-semibold px-6 py-3 hover:bg-slate-100"
        >
          Download SVG
        </a>
      </div>
      <p className="mt-8 text-sm text-slate-500">
        PNG and JPG are generated from the same design as the site header. SVG is in{" "}
        <code className="bg-slate-200 px-1 rounded">public/logo/pegtag-logo.svg</code>.
      </p>
    </div>
  );
}
