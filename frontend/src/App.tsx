import { Routes, Route } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { useMeta } from "./data/useData";
import { Overview } from "./pages/Overview";
import { KpiDetail } from "./pages/KpiDetail";
import { Methodology } from "./pages/Methodology";
import { PerformanceDetail } from "./pages/PerformanceDetail";
import { LocalFinances } from "./pages/LocalFinances";
import { NotFound } from "./pages/NotFound";
import { Trajet } from "./pages/Trajet";
import { SpendingBreakdown } from "./pages/SpendingBreakdown";

export default function App() {
  const meta = useMeta();
  return (
    <AppShell lastUpdated={meta?.last_run}>
      <Routes>
        <Route path="/" element={<Trajet />} />
        <Route path="/indicateurs" element={<Overview />} />
        <Route path="/kpi/:slug" element={<KpiDetail />} />
        <Route path="/methodologie" element={<Methodology />} />
        <Route path="/performance" element={<PerformanceDetail />} />
        <Route path="/finances-locales" element={<LocalFinances />} />
        <Route path="/depenses" element={<SpendingBreakdown />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AppShell>
  );
}
