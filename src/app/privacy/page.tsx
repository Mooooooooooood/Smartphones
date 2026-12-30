import { CONTACT, PRIVACY } from "@/content/privacy";
import { LinkButton } from "@/components/ui/controls";
import { StageBar } from "@/components/ui/bars";
import { Character } from "@/components/ui/art";
import { Speech, Talk } from "@/components/ui/Stage";

export const metadata = { title: "Privacy" };

export default function PrivacyPage() {
  const [[, short], ...parts] = PRIVACY.parts;
  return (
    <Talk
      bar={<StageBar exit="/about" exitLabel="Back to About"><h1>Privacy</h1></StageBar>}
      art="world-forest"
      figures={<Character who="bea" mood="happy" />}
    >
      <Speech who="bea" title="Nobody watches you play"><p>{short}</p></Speech>
      {parts.map(([title, text]) => (
        <section key={title} className="box p-4">
          <h2 className="text-m">{title}</h2>
          <p className="mt-1 text-soft">{text}</p>
        </section>
      ))}
      {CONTACT ? <section className="box p-4"><h2 className="text-m">Questions</h2><p className="mt-1 text-soft">Write to {CONTACT}.</p></section> : null}
      <p className="text-center text-soft">Last changed on {PRIVACY.date}</p>
      <LinkButton tone="gold" href="/">Play</LinkButton>
    </Talk>
  );
}
