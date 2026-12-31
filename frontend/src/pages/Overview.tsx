import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { REGISTRY, THEMES, buildView } from "../data/registry";
import { getKpi } from "../data/api";
import type { KpiView } from "../data/types";
import { KpiCard, KpiCardSkeleton, KpiCardError } from "../components/KpiCard";
import { usePageTitle } from "../components/usePageTitle";

type Card = { slug: string; ok: true; view: KpiView } | { slug: string; ok: false };

export function Overview() {
  usePageTitle("Tous les indicateurs");
  const [cards, setCards] = useState<Card[] | null>(null); // null = loading
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let alive = true;
    Promise.allSettled(
      REGISTRY.map((e) => getKpi(e.apiId).then((raw) => buildView(e.slug, raw))),
    ).then((results) => {
      if (!alive) return;
      setCards(
        results.map((r, i) =>
          r.status === "fulfilled"
            ? { slug: REGISTRY[i].slug, ok: true as const, view: r.value }
            : { slug: REGISTRY[i].slug, ok: false as const },
        ),
      );
    });
    return () => { alive = false; };
  }, [reloadKey]);

  const retry = useCallback(() => {
    setCards(null);
    setReloadKey((k) => k + 1);
  }, []);

  const loading = cards === null;
  const allFailed = !!cards && cards.length > 0 && cards.every((c) => !c.ok);

  return (
    <div className="overview">
      <h1 className="sr-only">
        Fiscoscope — indicateurs d’efficacité de l’administration publique française
      </h1>
      <p className="overview__intro">
        Des indicateurs mesurant l’efficacité de l’administration publique française,
        à partir de données publiques&nbsp;: séries longues (depuis 1995 pour la plupart)
        et, lorsque c’est possible, comparaison avec d’autres pays.
      </p>
      <p className="overview__teaser">
        <Link to="/">Où vont 1&nbsp;000&nbsp;€ de dépense publique&nbsp;?</Link> Retraites, hôpitaux,
        écoles, intérêts de la dette&nbsp;: la répartition, année par année.
      </p>

      {allFailed ? (
        <div className="state state--error" role="alert">
          <p>Impossible de charger les indicateurs pour le moment.</p>
          <button type="button" className="link-button" onClick={retry}>Réessayer</button>
        </div>
      ) : (
        THEMES.map((theme) => {
          const entries = REGISTRY.filter((e) => e.theme === theme.id);
          return (
            <section key={theme.id} className="theme-section">
              <h2 className="theme-section__title">{theme.label}</h2>
              <div className="kpi-grid">
                {loading
                  ? entries.map((e) => <KpiCardSkeleton key={e.slug} />)
                  : entries.map((e, i) => {
                      const card = cards!.find((c) => c.slug === e.slug);
                      return card && card.ok ? (
                        <KpiCard key={e.slug} view={card.view} index={i} />
                      ) : (
                        <KpiCardError key={e.slug} title={e.title} onRetry={retry} index={i} />
                      );
                    })}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}
