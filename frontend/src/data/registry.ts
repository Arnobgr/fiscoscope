import type { KpiView, Unit } from "./types";
import {
  type AdaptBase, adaptStandard, adaptSustainability, adaptOutcomes,
  adaptTaxExpenditure, adaptMonthly, adaptPensions, adaptDeficitSubsector, adaptPerformance, adaptForecastErrors,
  adaptProcurement, adaptEducationEffort, adaptEducationLevels,
  withPerCapita,
} from "./adapters";

export type ThemeId = "efficacite" | "soutenabilite" | "depenses";
export const THEMES: { id: ThemeId; label: string }[] = [
  { id: "efficacite", label: "Efficacité administrative" },
  { id: "soutenabilite", label: "Soutenabilité des finances publiques" },
  { id: "depenses", label: "Dépenses & résultats" },
];

type Adapter = (raw: never, b: AdaptBase) => KpiView;
export interface Entry {
  slug: string; apiId: string; theme: ThemeId; unit: Unit; unitLabel: string;
  title: string; explainer: string; adapter: Adapter;
}

const e = (slug: string, theme: ThemeId, unit: Unit, unitLabel: string, title: string, explainer: string, adapter: Adapter): Entry =>
  ({ slug, apiId: `kpi_${slug}`, theme, unit, unitLabel, title, explainer, adapter });

export const REGISTRY: Entry[] = [
  e("overhead_rate", "efficacite", "percent", "% de la dépense publique", "Part de la masse salariale publique",
    "Rémunération de l’ensemble des agents publics (État, collectivités locales, hôpitaux, sécurité sociale) rapportée à la dépense publique totale. Ce n’est pas un coût administratif : la masse salariale publique comprend les enseignants, les soignants, les policiers et les militaires. En 2024, l’éducation en représente 28,7 %, la santé 19,3 % et les services généraux des administrations seulement 13,1 % (Eurostat).", adaptStandard),
  e("admin_overhead", "efficacite", "percent", "% de la dépense publique", "Masse salariale des services généraux",
    "Rémunération des agents des services publics généraux — exécutif et assemblées, administration financière et fiscale, affaires étrangères, services généraux de l’État, des collectivités locales et de la sécurité sociale — rapportée à la dépense publique totale. C’est la mesure la plus proche d’un coût administratif dans la nomenclature internationale COFOG : les enseignants, soignants, policiers et militaires n’y sont pas comptés. Elle ne couvre ni les dépenses de fonctionnement hors salaires, ni le personnel administratif rattaché aux autres fonctions (gestion des hôpitaux, des établissements scolaires…).", adaptStandard),
  e("friction_ratio", "efficacite", "percent", "% des recettes publiques", "Poids du socle de l’État",
    "Poids des fonctions support et régaliennes de base (services publics généraux, défense, ordre et sécurité publics) rapporté aux recettes : la part des recettes consacrée au socle de fonctionnement de l’État.", adaptStandard),
  e("productive_spend", "depenses", "percent", "% de la dépense publique", "Affaires économiques, environnement et logement",
    "Part des dépenses publiques consacrée à trois fonctions de la nomenclature internationale COFOG : les affaires économiques (transports, énergie, agriculture, industrie…), la protection de l’environnement, et le logement et les équipements collectifs. L’éducation et la santé n’en font pas partie : elles sont comptées dans leurs propres fonctions.", adaptStandard),
  e("public_employment", "efficacite", "percent", "% de l’emploi total", "Emploi public (% de l’emploi total)",
    "Part des personnes employées par les administrations publiques (État, collectivités locales, hôpitaux publics, sécurité sociale) dans l’emploi total, selon l’OCDE. Les niveaux se comparent avec prudence : un même service (santé, éducation, transports…) peut être assuré par des agents publics dans un pays et par des entreprises ou des associations financées sur fonds publics dans un autre.", adaptStandard),
  e("wage_ratio", "efficacite", "percent", "% des salaires privés", "Masse salariale public / privé",
    "Masse salariale publique rapportée à la masse salariale privée : mesure le poids relatif de l’emploi public dans la rémunération du pays.", adaptStandard),
  e("procurement_competition", "efficacite", "percent", "% des marchés concurrentiels au nombre d’offres connu", "Concurrence dans la commande publique",
    "Part des marchés publics pour lesquels l’acheteur n’a reçu qu’une seule offre. Les marchés passés sans publicité ni mise en concurrence, permis sous certains seuils et dans des cas prévus par la loi, sont comptés à part : ils n’ont souvent qu’une offre par construction. Une seule offre n’est pas une irrégularité : elle peut tenir à un marché étroit, à un petit lot ou à l’éloignement. Les données sont celles que les acheteurs publient (données essentielles de la commande publique), consolidées par un projet indépendant : elles ne couvrent pas tous les marchés, et le nombre d’offres n’est connu que pour une partie d’entre eux. La série commence en 2024 ; une année reste incomplète jusqu’au 30 juin suivant et n’apparaît d’ici là que sur le graphique.", adaptProcurement),
  e("tax_burden", "soutenabilite", "percent", "% du PIB", "Impôts et cotisations (% du PIB)",
    "Ensemble des impôts et cotisations sociales perçus par les administrations publiques, en % du PIB, selon la définition harmonisée de l’OCDE (Revenue Statistics), qui permet de comparer les pays sur la même base depuis 1965. Ce taux diffère légèrement du « taux de prélèvements obligatoires » publié par l’INSEE et de celui d’Eurostat, dont les périmètres ne sont pas tout à fait les mêmes.",
    withPerCapita(adaptStandard, "% du PIB", [{ title: "Impôts et cotisations par habitant", lines: [["france", "France"]] }])),
  e("sustainability", "soutenabilite", "percent", "% du PIB", "Déficit public & dette",
    "Solde public (déficit ou excédent) en % du PIB, accompagné de la dette publique au sens de Maastricht. Indique si les finances publiques sont soutenables dans la durée.", adaptSustainability),
  e("deficit_subsector", "soutenabilite", "percent", "% du PIB", "Déficit : État, collectivités, Sécurité sociale",
    "Solde (déficit ou excédent) de chacune des trois composantes des administrations publiques, en % du PIB : l’État et les organismes centraux, les collectivités locales, les administrations de sécurité sociale (régimes de base et complémentaires, assurance chômage, hôpitaux). Le chiffre mis en avant est celui de l’État. Chaque solde s’entend après les transferts entre administrations : l’État finance une partie des ressources des collectivités et de la Sécurité sociale. Les collectivités ne peuvent emprunter que pour investir.", adaptDeficitSubsector),
  e("forecast_errors", "soutenabilite", "pp", "de PIB, constaté moins prévu", "Déficit prévu et déficit constaté",
    "Chaque printemps et chaque automne, le gouvernement notifie à la Commission européenne le déficit public des années passées et sa prévision pour l’année en cours. L’écart rapporte le déficit finalement constaté (première estimation, publiée l’année suivante) à celui prévu, en points de PIB : négatif quand le déficit a été plus élevé que prévu. La prévision retenue est celle d’avril, à défaut celle d’octobre, faite avec neuf mois de l’année connus. Ce n’est pas l’objectif voté dans la loi de finances. Plusieurs notifications ne contiennent aucune prévision, dont toutes celles de 2024 et 2025.", adaptForecastErrors),
  e("debt_service", "soutenabilite", "percent", "% des recettes publiques", "Charge de la dette",
    "Intérêts de la dette publique rapportés aux recettes : la part des recettes absorbée par le seul service de la dette, avant toute dépense.",
    withPerCapita(adaptStandard, "% des recettes", [{ title: "Intérêts de la dette par habitant", lines: [["france", "France"]] }])),
  e("pension_investment", "soutenabilite", "ratio", "l’investissement public", "Protection sociale vs investissement",
    "Dépenses de protection sociale (retraites, chômage, famille, maladie, etc.) rapportées à l’investissement public : combien de fois l’État dépense en transferts sociaux ce qu’il investit pour l’avenir.", adaptStandard),
  e("pensions", "depenses", "percent", "% de la dépense publique", "Dépenses de vieillesse (retraites)",
    "Dépenses publiques consacrées à la vieillesse — pensions de retraite, y compris celles des fonctionnaires, et aides à l’autonomie des personnes âgées — en part de la dépense publique totale, puis en % du PIB. Les pensions de réversion (fonction « survivants ») n’y sont pas comprises. Le niveau dépend aussi de la démographie : la part des personnes âgées dans la population diffère d’un pays à l’autre.", adaptPensions),
  e("outcomes", "depenses", "mixed", "% du PIB, dépense de santé", "Dépenses de santé vs espérance de vie",
    "Dépenses publiques de santé (% du PIB) et espérance de vie à la naissance, présentées comme deux séries parallèles. L’espérance de vie dépend de l’ensemble du système de santé et de facteurs hors santé : à chacun d’apprécier comment les résultats accompagnent la dépense.", adaptOutcomes),
  { ...e("education_effort", "depenses", "percent1", "% du PIB", "Dépenses d’éducation (% du PIB)",
    "Dépense publique d’enseignement, de la maternelle à l’université, rapportée à la richesse produite dans l’année (fonction 09 de la nomenclature internationale COFOG). Cette part dépend aussi de la croissance du PIB : elle peut baisser quand le budget augmente. Calcul\u00a0: dépense d’éducation divisée par la dépense publique totale, puis multipliée par la part de cette dépense totale dans le PIB. Ces montants viennent de la page «\u00a0Où vont 1\u00a0000\u00a0€\u00a0»\u00a0; la méthode donnée plus bas est la sienne.", adaptEducationEffort),
    apiId: "spending_breakdown" },
  { ...e("education_levels", "depenses", "percent", "% de la dépense d’éducation, collège et lycée", "Dépenses d’éducation par niveau",
    "Répartition de la dépense publique d’enseignement entre les niveaux de la nomenclature COFOG. Les services annexes regroupent notamment les cantines et les transports scolaires. «\u00a0Autres\u00a0» réunit l’enseignement postsecondaire non supérieur, la recherche sur l’enseignement et les dépenses sans niveau défini ou non classées ailleurs. Ces montants viennent de la page «\u00a0Où vont 1\u00a0000\u00a0€\u00a0»\u00a0; la méthode donnée plus bas est la sienne.", adaptEducationLevels),
    apiId: "spending_breakdown" },
  e("tax_expenditure", "depenses", "eur_bn", "de recettes non perçues par an", "Dépenses fiscales (niches)",
    "Coût des dépenses fiscales (« niches ») — recettes auxquelles l’État renonce via exonérations, taux réduits et crédits d’impôt — d’après l’estimation GTED. Les deux dernières années sont des prévisions.", adaptTaxExpenditure),
  e("performance", "depenses", "percent", "% des indicateurs", "Part des cibles de performance atteintes",
    "Chaque programme du budget de l’État s’engage sur des indicateurs de performance (délais de jugement, taux d’insertion, coût d’un service…), avec une cible fixée par l’administration et un résultat publié chaque année dans le rapport annuel de performance. Part des indicateurs dont la cible a été atteinte, telle que publiée par le ministère de l’Économie et des Finances. Les cibles sont fixées, et parfois révisées, par l’administration elle-même, et la liste des indicateurs change chaque année : une hausse ne signifie pas à elle seule une meilleure performance. Chaque année, entre un cinquième et plus d’un quart des indicateurs n’ont pas de résultat renseigné.", adaptPerformance),
  e("monthly_execution", "depenses", "eur", "écart cumulé entre recettes et dépenses", "Exécution budgétaire mensuelle",
    "Recettes et dépenses du budget général de l’État, cumulées mois par mois sur l’année en cours : le suivi le plus récent de l’exécution budgétaire.", adaptMonthly),
];

export function bySlug(slug: string): Entry | undefined {
  return REGISTRY.find((x) => x.slug === slug);
}
export function buildView(slug: string, raw: unknown): KpiView {
  const entry = bySlug(slug);
  if (!entry) throw new Error(`unknown KPI slug: ${slug}`);
  const { slug: s, title, explainer, unit, unitLabel } = entry;
  return { ...entry.adapter(raw as never, { slug: s, title, explainer, unit }), unitLabel, raw };
}
