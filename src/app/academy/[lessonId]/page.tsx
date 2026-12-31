import LessonScreen from "@/features/academy/LessonScreen";
import { ALL_LESSONS, lessonById } from "@/content/academy";

export function generateStaticParams() {
  return ALL_LESSONS.map((l) => ({ lessonId: l.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ lessonId: string }> }) {
  return { title: lessonById((await params).lessonId)?.title };
}

export default async function Page({ params }: { params: Promise<{ lessonId: string }> }) {
  const { lessonId } = await params;
  return <LessonScreen lessonId={lessonId} />;
}
