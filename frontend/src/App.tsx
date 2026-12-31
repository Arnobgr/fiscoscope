import { useEffect, useRef } from "react";
import { Routes, Route, useLocation, useNavigationType } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { useMeta } from "./data/useData";
import { Area } from "./pages/Area";
import { Overview } from "./pages/Overview";
import { KpiDetail } from "./pages/KpiDetail";
import { Methodology } from "./pages/Methodology";
import { PerformanceDetail } from "./pages/PerformanceDetail";
import { LocalFinances } from "./pages/LocalFinances";
import { NotFound } from "./pages/NotFound";
import { Home } from "./pages/Home";
import { QuestionPage } from "./pages/QuestionPage";
import { Questions } from "./pages/Questions";
import { SpendingBreakdown } from "./pages/SpendingBreakdown";

export default function App() {
  const meta = useMeta();
  const { pathname } = useLocation();
  const navigation = useNavigationType();
  const shown = useRef(pathname);
  // A new page opens at the top, read from its title; Back and Forward (POP) keep the browser's own position.
  useEffect(() => {
    if (pathname === shown.current) return;
    shown.current = pathname;
    if (navigation !== "POP") window.scrollTo(0, 0);
    const title = document.querySelector("h1");
    if (title) { title.tabIndex = -1; title.focus({ preventScroll: true }); }
  }, [pathname, navigation]);
  return (
    <AppShell lastUpdated={meta?.last_run}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/postes/:id" element={<Area />} />
        <Route path="/questions" element={<Questions />} />
        <Route path="/questions/:slug" element={<QuestionPage />} />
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
