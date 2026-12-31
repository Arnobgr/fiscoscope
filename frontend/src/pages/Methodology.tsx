import { Link } from "react-router-dom";
import { usePageTitle } from "../components/usePageTitle";
import { fmtNumber } from "../data/format";
import { COMPARABLE } from "../data/verdict";

export function Methodology() {
  usePageTitle("Méthodologie");
  return (
    <article className="methodology-page">
      <nav className="breadcrumb"><Link to="/indicateurs">← Tous les indicateurs</Link></nav>
      <h1>Méthodologie</h1>
      <p>
        Fiscoscope mesure la productivité et l’efficacité de l’administration publique française
        à partir de données publiques, sous forme de ratios (par euro dépensé), sur longue période
        (depuis 1995) et, lorsque c’est possible, en comparaison d’autres pays européens.
      </p>
      <h2>Comment Fiscoscope compare</h2>
      <p>
        Fiscoscope compare chaque chiffre à un repère, quand il en existe un de juste. Il nomme ce repère
        et dit si c’est plus, moins ou comparable. Il ne dit jamais s’il faudrait
        dépenser plus ou moins, ni si un résultat est bon ou mauvais.
      </p>
      <ul>
        <li><strong>Les dix postes de dépense</strong> ont deux repères, tous deux dans l’Union européenne à 27&nbsp;: la part (combien d’euros sur 1&nbsp;000&nbsp;€ dépensés) et l’effort (combien en % du PIB). Les deux peuvent se contredire&nbsp;: un pays qui dépense plus en tout peut consacrer à un poste une plus petite part, mais un effort plus grand. Si l’Europe n’est pas encore publiée pour l’année, le poste n’a pas de verdict.</li>
        <li><strong>Les questions et les indicateurs</strong> sont comparés à une moyenne quand les données en ont une (OCDE, Union européenne à 27 ou six pays européens), la dernière année connue des deux côtés. Sinon, le repère est la même série dix ans plus tôt, ou à son début si elle est plus courte. La phrase donne toujours les deux chiffres.</li>
        <li><strong>Les niveaux d’éducation</strong>&nbsp;: seules les écoles, les collèges et les lycées sont comparés à l’Europe. L’enseignement supérieur ne l’est pas, car la recherche universitaire n’est pas comptée partout au même endroit.</li>
        <li><strong>Les objectifs et les prévisions de l’État</strong> ont pour repère ce que l’État avait lui-même annoncé.</li>
        <li><strong>Les départements et les régions</strong> sont comparés à la médiane de leur niveau, la même année, pour la durée de désendettement seulement.</li>
      </ul>
      <p>
        «&nbsp;Comparable&nbsp;» veut dire que l’écart avec le repère est de moins de {fmtNumber(COMPARABLE * 100)}&nbsp;%, ou que les deux
        chiffres sont égaux une fois arrondis comme ils sont affichés. L’écart est calculé avant cet
        arrondi, sauf pour la part des dix postes, comparée en euros entiers. Quand les deux valeurs sont des
        déficits, c’est leur taille qui est comparée. Les années qui ne sont encore que des projections
        n’entrent dans aucun verdict. Une évolution racontée dans le texte («&nbsp;la part a gagné 10&nbsp;€&nbsp;»)
        est donnée telle quelle, sans cette règle.
      </p>
      <p>
        Sans repère juste, il n’y a pas de verdict. C’est le cas de l’exécution mensuelle du budget, du
        déficit par sous-secteur et des dépenses fiscales&nbsp;: ces dernières sont en euros courants, et leur
        hausse peut n’être que celle des prix.
      </p>
      <h2>Sources</h2>
      <ul>
        <li><strong>INSEE</strong> — comptes nationaux (séries BDM), pour les agrégats des administrations publiques et le PIB ; population moyenne et indice des prix à la consommation, pour les montants en euros par habitant.</li>
        <li><strong>Eurostat</strong> — comptes des administrations publiques (dépenses par fonction COFOG, soldes par sous-secteur, intérêts, recettes, détenteurs de la dette), pour la France et les pays comparés (Allemagne, Espagne, Italie, Pays-Bas, Suède) et la moyenne de l’Union européenne ; tableaux de notification de la procédure de déficit excessif (avril et octobre, depuis 2008), pour les prévisions de déficit du gouvernement. Eurostat ne garde en ligne que les deux dernières notifications : les plus anciennes sont lues dans les copies d’archive de la Wayback Machine (Internet Archive), et le constat de 2022 vient de l’INSEE (chiffres notifiés en mars 2023).</li>
        <li><strong>OCDE</strong> — Government at a Glance 2025 (dont l’emploi public), Revenue Statistics (impôts et cotisations) et statistiques de santé, pour les pays comparés (Allemagne, Espagne, Italie, Pays-Bas, Royaume-Uni, Suède), la moyenne de l’OCDE et l’espérance de vie.</li>
        <li><strong>GTED</strong> — Global Tax Expenditures Database (CC-BY-4.0), pour les dépenses fiscales.</li>
        <li><strong>Urssaf</strong> — masse salariale du secteur privé (open.urssaf.fr), pour le ratio masse salariale public / privé.</li>
        <li><strong>Ministère de l’Économie et des Finances</strong> — situation mensuelle du budget de l’État (data.economie.gouv.fr), pour l’exécution budgétaire mensuelle ; indicateurs de performance des programmes du budget de l’État (cibles et résultats publiés dans les rapports annuels de performance, et part des cibles atteintes depuis 2007), pour les cibles de performance.</li>
        <li><strong>DECP consolidées</strong> — données essentielles de la commande publique, publiées par chaque acheteur et consolidées par un projet indépendant de Colin Maudry (data.gouv.fr, Licence Ouverte 2.0 ; code : github.com/ColinMaudry/decp-processing), pour la concurrence dans la commande publique. La consolidation, le dédoublonnage et les catégories d’acheteurs sont son œuvre, pas celle de l’administration.</li>
        <li><strong>OFGL</strong> — Observatoire des finances et de la gestion publique locales (data.ofgl.fr, Licence Ouverte), comptes consolidés des départements et des régions, pour les finances locales.</li>
      </ul>
      <h2>Limites</h2>
      <p>
        Les comparaisons tirées d’Eurostat portent sur cinq pays, depuis 1995 pour la plupart des
        séries, et sur la moyenne de
        l’Union européenne à 27, agrégat publié par Eurostat (depuis 2010 pour les dépenses par
        fonction) ; le Royaume-Uni n’y figure plus depuis le Brexit. Les comparaisons tirées de
        l’OCDE incluent le Royaume-Uni mais débutent en 2007 (1965 pour les impôts et cotisations) ; la
        « moyenne des 6 pays » qui accompagne certaines d’entre elles est la moyenne simple (non pondérée) des six pays comparés, et non la moyenne de
        l’ensemble des pays de l’OCDE. Les dernières années de certaines séries sont des prévisions.
      </p>
      <h2>Euros par habitant</h2>
      <p>
        Pour les indicateurs exprimés en euros ou en part du PIB, une seconde vue donne le montant
        par habitant : le montant annuel en euros courants est divisé par la population moyenne de
        l’année (INSEE, France entière), puis converti en euros constants de la dernière année
        complète avec l’indice des prix à la consommation de l’INSEE, disponible depuis 1996. Cette
        vue porte sur la France seule : comparer des euros par habitant entre pays demanderait de
        corriger les écarts de prix, les comparaisons internationales restent donc exprimées en ratios.
      </p>
      <h2>Finances locales</h2>
      <p>
        Les comptes des départements et des régions viennent des bases consolidées de l’OFGL,
        établies à partir des balances comptables de la DGFiP : budget principal et budgets annexes
        réunis, sans les flux entre eux. Les montants sont divisés par la population totale de
        l’INSEE au 1er janvier de l’année, puis convertis en euros constants de la dernière année
        complète avec l’indice des prix à la consommation. La durée de désendettement rapporte
        l’encours de dette à l’épargne brute (recettes moins dépenses de fonctionnement) ; elle
        n’est pas calculée quand l’épargne brute est négative. Chaque série commence la première
        année où la collectivité existe sous sa forme actuelle : 2021 pour l’Alsace (fusion du
        Bas-Rhin et du Haut-Rhin), 2019 pour Paris (commune et département réunis), 2015 pour le
        Rhône et la Métropole de Lyon, 2016 pour les régions (nouvelle carte) et 2018 pour la
        Corse (collectivité unique). Depuis la réforme de 2021, départements et régions reçoivent
        une part de la TVA à la place de la plupart de leurs impôts locaux : la ligne « Impôts et
        taxes », qui l’inclut, reste continue. La durée de désendettement de chaque
        territoire est comparée à la médiane de tous les départements, ou de toutes les régions, la
        même année ; cette médiane laisse de côté ceux dont l’épargne brute est négative. Les autres
        chiffres sont présentés sans comparaison.
      </p>
      <h2>Où vont 1&nbsp;000&nbsp;€ de dépense publique</h2>
      <p>
        La page répartit les dépenses totales des administrations publiques (État, collectivités
        locales et sécurité sociale réunis, sans les transferts entre elles) selon les dix fonctions
        de la nomenclature internationale COFOG et leurs sous-fonctions, ramenées à 1&nbsp;000&nbsp;€
        (Eurostat). La COFOG classe les dépenses par objectif, pas par ministère : ce n’est ni le
        budget de l’État, ni l’emploi de 1&nbsp;000&nbsp;€ d’impôts. Les montants sont arrondis à l’euro de
        sorte que les fonctions totalisent exactement 1&nbsp;000&nbsp;€. Les pays comparés sont affichés pour
        les années où Eurostat publie leurs données : depuis 1995 pour les fonctions, et depuis 1995
        (Espagne, Pays-Bas), 2000 (Allemagne) ou 2001 (Italie, Suède) pour les sous-fonctions ;
        depuis 2010 pour l’Union européenne. Les dernières années peuvent être provisoires : la page
        le signale.
      </p>
      <h2>Phrases de contexte</h2>
      <p>
        La phrase sous la valeur de chaque indicateur est calculée automatiquement à chaque mise à
        jour des données, sur la série principale (en ratio, France). Elle retient le premier de ces
        trois faits qui s’applique : la valeur la plus haute ou la plus basse depuis une année
        remontant à cinq ans ou plus (« depuis le début de la série » si elle n’a jamais été atteinte,
        pour une série d’au moins dix ans) ; la France au plus haut ou au plus bas des pays
        comparés, l’année la plus récente où tous ont une valeur (les moyennes ne comptent pas comme
        un pays) ; sinon, l’évolution sur dix ans. Les prévisions sont exclues. Les révisions des
        années passées par l’INSEE ou Eurostat peuvent changer la phrase. Trois
        indicateurs ont un simple décompte ou montant, sans rang : les cibles de performance (liste
        d’indicateurs différente chaque année), les prévisions de déficit et l’exécution mensuelle. Pour la
        commande publique, la phrase donne la part des marchés dont le nombre d’offres est connu.
      </p>
    </article>
  );
}
