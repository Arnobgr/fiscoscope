import { useState } from "react";
import { EUROSTAT_PEERS } from "../../data/adapters";
import { fmtEurHab, fmtPercent } from "../../data/format";
import { STREAMS, hasDetail, streamValues, type Stream } from "../../data/streams";
import type { SpendingYear } from "../../data/types";

const COUNTRIES: [string, string][] = [["FRA", "France"], ["EU27_AVG", "UE à 27"], ...EUROSTAT_PEERS];
const HEIGHT = 380; // px, the tallest column
const pct = (v: number) => fmtPercent(v, 1);

export function Neighbours({ year, data, selected }: { year: string; data: Record<string, SpendingYear>; selected: Stream }) {
  const [real, setReal] = useState(false);
  const rows = COUNTRIES.map(([iso, name]) => {
    const y = data[iso];
    return { iso, name, provisional: y?.provisional, gdp: hasDetail(y) ? y.pct_gdp : null, values: hasDetail(y) ? streamValues(y) : null };
  });
  const shown = rows.flatMap((r) => (r.values && r.gdp != null ? [{ ...r, values: r.values, gdp: r.gdp }] : []));
  const missing = rows.filter((r) => !shown.some((s) => s.iso === r.iso)).map((r) => r.name);
  const provisional = shown.filter((r) => r.provisional).map((r) => r.name);
  const maxGdp = Math.max(...shown.map((r) => r.gdp));
  const gdp = (iso: string) => shown.find((r) => r.iso === iso)?.gdp;
  const [france, eu] = [gdp("FRA"), gdp("EU27_AVG")];

  return (
    <>
      <p className="trajet__lead">
        Deux pays peuvent partager 1&nbsp;000&nbsp;€ de la même façon sans dépenser autant.
        {france != null && ` En ${year}, la dépense publique représente ${pct(france)} du PIB en France`}
        {france != null && eu != null && ` et ${pct(eu)} en moyenne dans l’Union européenne`}
        {france != null && "."}
      </p>
      <div className="neighbours__modes" role="group" aria-label="Hauteur des colonnes">
        <button type="button" aria-pressed={!real} onClick={() => setReal(false)}>Sur 1&nbsp;000&nbsp;€</button>
        <button type="button" aria-pressed={real} onClick={() => setReal(true)}>À taille réelle, en % du PIB</button>
      </div>
      {/* focusable, so that the keyboard can scroll it on a narrow screen */}
      <div className="neighbours__scroll" role="region" aria-label="Comparaison entre pays" tabIndex={0}>
        <ul className="neighbours">
          {shown.map(({ iso, name, gdp, values }) => (
            <li key={iso}>
              <div className="neighbours__column" aria-hidden="true">
                {STREAMS.map((s) => (
                  <div
                    key={s.id} className={s.id === selected.id ? "is-selected" : undefined}
                    style={{ height: (Math.max(0, values[s.id]) / 1000) * HEIGHT * (real ? gdp / maxGdp : 1) }}
                  />
                ))}
              </div>
              <span className="neighbours__name">{name}</span>
              <span className="neighbours__value">{real ? pct((values[selected.id] * gdp) / 1000) : fmtEurHab(values[selected.id])}</span>
              <span className="neighbours__unit">{real ? `du PIB, sur ${pct(gdp)} au total` : "sur 1\u00a0000\u00a0€"}</span>
            </li>
          ))}
        </ul>
      </div>
      <p className="trajet__note">
        En bleu&nbsp;: {selected.label}. Données {year}{provisional.length > 0 && ` (provisoires\u00a0: ${provisional.join(", ")})`}.
        {real && " Parts du PIB calculées sur les montants arrondis."}
        {missing.length > 0 && ` Pas de données ${year}\u00a0: ${missing.join(", ")}.`}
      </p>
    </>
  );
}
