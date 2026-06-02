import { Nav } from "@/components/Nav";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { OptimizerScreen } from "@/components/optimizer/OptimizerScreen";

export const metadata = {
  title: "Optimizer · split — Prompt Optimizer",
  description: "Configure, submit, watch it race itself.",
};

export default function OptimizerPage() {
  return (
    <>
      <Nav right={{ ghost: { label: "@you", href: "/dashboard" } }} />
      <ProtectedRoute>
        <OptimizerScreen />
      </ProtectedRoute>
    </>
  );
}
