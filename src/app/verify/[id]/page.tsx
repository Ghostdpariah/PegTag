import VerifyClient from "./client";

interface PageProps {
  params: Promise<{ id: string }>; // ✅ Next.js 16 Type: It's a Promise!
}

export default async function VerifyPage(props: PageProps) {
  // ✅ 1. Await the params before touching them
  const params = await props.params;

  // ✅ 2. Pass unwrapped ID to Client Component
  return <VerifyClient id={params.id} />;
}
