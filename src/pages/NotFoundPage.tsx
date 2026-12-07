import { Link } from "@tanstack/react-router";

export function NotFoundPage() {
  return (
    <>
      <h1>ページが見つかりません</h1>
      <p>URL を確かめるか、ホームから探してください</p>
      <Link to="/">ホームに戻る</Link>
    </>
  );
}
