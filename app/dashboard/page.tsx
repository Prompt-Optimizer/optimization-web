import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { RunsDashboard } from "@/components/dashboard/RunsDashboard";

export const metadata = {
  title: "Runs — Prompt Optimizer",
  description: "Every optimization run you've ever started — recent first.",
};

export default function DashboardPage() {
  return (
    <>
      <Nav right={{ cta: { label: "→ new run", href: "/app" } }} />
      <main className="grow">
        <ProtectedRoute>
          <RunsDashboard />
        </ProtectedRoute>
      </main>
      <Footer
        links={[
          { label: "overview", href: "/" },
          { label: "docs", href: "/algorithms" },
          { label: "optimizer", href: "/app" },
        ]}
      />
    </>
  );
}
