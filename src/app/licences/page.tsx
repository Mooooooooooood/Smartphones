import { licences } from "@/content/licences";
import { LinkButton } from "@/components/ui/controls";
import { StageBar } from "@/components/ui/bars";
import { Character, Sign } from "@/components/ui/art";
import { Speech, Talk } from "@/components/ui/Stage";

export const metadata = { title: "Licences" };

/** Without the line breaks that such files have for screens of eighty letters. */
const paragraphs = (text: string) => text.split(/\n\s*\n/).map((p) => p.replace(/-{5,}/g, "").replace(/\s+/g, " ").trim()).filter(Boolean);

export default function LicencesPage() {
  return (
    <Talk
      bar={<StageBar exit="/about" exitLabel="Back to About"><h1>Licences</h1></StageBar>}
      art="world-snow"
      figures={<Character who="vera" />}
    >
      <Speech who="vera" title="Parts of this game come from others"><p>Everybody may use them, as long as their terms come along. So here they are. Tap a name.</p></Speech>
      {licences().map(({ names, text }) => (
        <details key={names[0]} className="box group">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 p-3 [&::-webkit-details-marker]:hidden">
            <span className="min-w-0 flex-1 wrap-anywhere">{names.join(", ")}</span>
            <Sign name="next" className="text-soft group-open:rotate-90" />
          </summary>
          <div className="px-3 pb-3 text-soft wrap-anywhere">{paragraphs(text).map((p, i) => <p key={i} className="mt-2">{p}</p>)}</div>
        </details>
      ))}
      <LinkButton tone="gold" href="/">Play</LinkButton>
    </Talk>
  );
}
