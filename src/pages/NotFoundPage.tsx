import { Link } from "@tanstack/react-router";

export function NotFoundPage() {
  return (
    <>
      {/* 当たるルートがなく head を使えないため、ここで題と noindex を付ける（NFR-021） */}
      <title>ページが見つかりません - 国会ノート</title>
      <meta name="robots" content="noindex, nofollow" />
      <h1>ページが見つかりません</h1>
      <p>URL を確かめるか、ホームから探してください</p>
      <Link
        to="/"
        className="text-primary underline underline-offset-4 hover:decoration-2 focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        ホームに戻る
      </Link>
    </>
  );
}
