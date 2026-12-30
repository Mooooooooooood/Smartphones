import BossScreen from "@/features/academy/BossScreen";
import { bossById, BOSSES } from "@/content/academy";

export function generateStaticParams() {
  return BOSSES.map((b) => ({ bossId: b.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ bossId: string }> }) {
  return { title: bossById((await params).bossId)?.title };
}

export default async function Page({ params }: { params: Promise<{ bossId: string }> }) {
  const { bossId } = await params;
  return <BossScreen bossId={bossId} />;
}
