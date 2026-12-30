import { LinkButton } from "@/components/ui/controls";
import { StageBar } from "@/components/ui/bars";
import { Character } from "@/components/ui/art";
import { Speech, Talk } from "@/components/ui/Stage";
import { APP_VERSION } from "@/lib/version";
import { CONTACT } from "@/content/privacy";

export const metadata = { title: "About" };

export default function AboutPage() {
  return (
    <Talk
      bar={<StageBar exit="/profile" exitLabel="Back to your profile"><h1>About Pawnquest</h1></StageBar>}
      art="world-meadow"
      figures={<><Character who="gallop" /><Character who="pip" mood="happy" /><Character who="bea" /></>}
    >
      <Speech who="pip" title="Learn chess as a pixel quest"><p>Lessons, puzzles, openings and six rivals, from how a pawn moves to your first real plans.</p></Speech>
      <section className="box p-4">
        <h2 className="text-m">What Pawnquest keeps</h2>
        <p className="mt-1 text-soft">Your name, your progress and your matches are saved on this device, and we never see them. There are no accounts, no ads and no tracking. Settings has a button that saves a copy for you.</p>
        <LinkButton small href="/privacy" className="mt-3">Privacy policy</LinkButton>
      </section>
      <section className="box p-4">
        <h2 className="text-m">Made with</h2>
        <p className="mt-1 text-soft">Most puzzles come from real games, out of the open puzzle collection of lichess.org (public domain). The typeface is Jersey by Sarah Cadigan-Fried (SIL Open Font License), the rules of chess come from chess.js by Jeff Hlywa (BSD License). Version {APP_VERSION}.</p>
        <LinkButton small href="/licences" className="mt-3">Licences</LinkButton>
      </section>
      {CONTACT ? <section className="box p-4"><h2 className="text-m">Questions</h2><p className="mt-1 text-soft select-text">Write to {CONTACT}.</p></section> : null}
      <LinkButton tone="gold" href="/">Play</LinkButton>
    </Talk>
  );
}
