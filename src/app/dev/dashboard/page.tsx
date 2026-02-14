// Dev-only: Preview dashboard for each tier without logging in.
// Only available when NODE_ENV === "development".
// Visit: http://localhost:3000/dev/dashboard

import { redirect } from "next/navigation";
import DevDashboardClient from "./client";

export default function DevDashboardPage() {
  if (process.env.NODE_ENV !== "development") {
    redirect("/");
  }

  return <DevDashboardClient />;
}
