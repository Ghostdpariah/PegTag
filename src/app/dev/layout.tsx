// Dev layout: no auth, minimal chrome. Blocked in production.
export default function DevLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
