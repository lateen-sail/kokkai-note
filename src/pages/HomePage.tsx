import { LatestSpeech } from "@/features/search/components/LatestSpeech";

// テーマの付箋と最近の会議は #32、#33 で足す
export function HomePage() {
  return (
    <>
      <h1>国会ノート</h1>
      <LatestSpeech />
    </>
  );
}
