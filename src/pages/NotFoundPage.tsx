import { Link } from "@tanstack/react-router";

export function NotFoundPage() {
  return (
    <>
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
