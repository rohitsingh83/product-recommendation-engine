import { Neighbours } from "./lab/Neighbours";
import { TryOrTrust } from "./lab/TryOrTrust";
import { WhyThisScore } from "./lab/WhyThisScore";

const TABS = [
  { id: "neighbours", name: "Find neighbours", view: Neighbours },
  { id: "try", name: "Try or trust", view: TryOrTrust },
  { id: "why", name: "Why this score", view: WhyThisScore },
];

export function Lab({ tab }: { tab?: string }) {
  const current = TABS.find((t) => t.id === tab) ?? TABS[0];
  return (
    <section className="page">
      <h1>Lab</h1>
      <nav className="tabs" aria-label="Experiments">
        {TABS.map((t) => <a key={t.id} href={`#/lab/${t.id}`} aria-current={t === current ? "page" : undefined}>{t.name}</a>)}
      </nav>
      <current.view />
    </section>
  );
}
