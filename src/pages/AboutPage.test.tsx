import { screen, within } from "@testing-library/react";
import { expect, it } from "vitest";

import { AboutPage } from "@/pages/AboutPage";
import { renderWithProviders } from "@/test/render";

const findSection = (name: string) => screen.findByRole("region", { name });

it("[3401][11702][11716] 目的、使い方、データの出典、データの更新時期を表示する", async () => {
  renderWithProviders(<AboutPage />);

  for (const name of ["使い方", "目的", "データの出典", "データの更新"]) {
    expect(await findSection(name)).toBeInTheDocument();
  }
  expect(await findSection("使い方")).toHaveTextContent(
    "発言のカードを選ぶと、その会議を会話の形で読めます。",
  );
  const source = within(await findSection("データの出典"));
  expect(
    source.getByText(/出典：国立国会図書館『国会会議録検索システム』/),
  ).toBeInTheDocument();
  const link = source.getByRole("link", {
    name: /国会会議録検索システムを開く/,
  });
  expect(link).toHaveAttribute("href", "https://kokkai.ndl.go.jp/");
  expect(link).toHaveAttribute("target", "_blank");
  expect(link).toHaveAttribute("rel", "noopener noreferrer");
  expect(
    link.querySelector(".lucide-square-arrow-up-right-exit"),
  ).toBeInTheDocument();
});

it("[3402] 発言の著作権と、非公式であることを、決めた文言で表示する", async () => {
  renderWithProviders(<AboutPage />);

  expect(await findSection("発言の著作権")).toHaveTextContent(
    "発言の著作権は各発言者に帰属します。本アプリは著作権法第40条1項に基づき、国会での発言を原文のまま表示しています",
  );
  expect(await findSection("非公式のアプリです")).toHaveTextContent(
    "本アプリは個人が開発したもので、国立国会図書館、衆議院、参議院とは関係ありません",
  );
});

it("[13205] 開発者のパネルから、GitHub を新しいタブで開く", async () => {
  renderWithProviders(<AboutPage />);

  const developer = await findSection("開発者");
  expect(developer).toHaveTextContent(
    "国会ノートは、lateen-sail が個人で開発しています。",
  );
  const link = within(developer).getByRole("link", { name: /GitHub を開く/ });
  expect(link).toHaveAttribute("href", "https://github.com/lateen-sail");
  expect(link).toHaveAttribute("target", "_blank");
  expect(link).toHaveAttribute("rel", "noopener noreferrer");
});

it("[3402] プライバシーポリシーを末尾に表示する", async () => {
  renderWithProviders(<AboutPage />);

  const policy = await findSection("プライバシーポリシー");
  for (const name of [
    "ブラウザに保存する情報",
    "外部に送る情報",
    "使っていないもの",
  ]) {
    expect(
      within(policy).getByRole("heading", { level: 3, name }),
    ).toBeInTheDocument();
  }
  expect(within(policy).getByText(/最終更新日/)).toBeInTheDocument();
  expect(screen.getAllByRole("region").at(-1)).toBe(policy);
});

it("[12002] 送信の間隔のために保存する時刻を、プライバシーポリシーに書く", async () => {
  renderWithProviders(<AboutPage />);

  const policy = await findSection("プライバシーポリシー");
  expect(
    within(policy).getByText(/次に送れる時刻も保存します/),
  ).toBeInTheDocument();
});

it("[12205][12206] データの作り方と更新の時刻を表示する", async () => {
  renderWithProviders(<AboutPage />);

  expect(await findSection("データの出典")).toHaveTextContent(
    "発言数とテーマの分類は、検索結果をもとに国会ノートが作成しています。",
  );
  expect(await findSection("データの更新")).toHaveTextContent(
    "ホーム、最近の会議、テーマごとの新しい発言は、1日1回、朝に更新します。",
  );
});

it("[12207] 外部に送る情報と、公開日を表示する", async () => {
  renderWithProviders(<AboutPage />);

  const policy = await findSection("プライバシーポリシー");
  expect(policy).toHaveTextContent(
    "国立国会図書館：キーワードの検索、絞り込み、続きの表示、会議の表示のため、お使いのブラウザから検索の条件を送ります。IPアドレスやブラウザの情報も伝わります。",
  );
  expect(policy).toHaveTextContent(
    "Vercel（このアプリの配信に使っているサービス）：IPアドレス、ブラウザの情報、開いたページのURLが、アクセスの記録として自動で残ります。検索結果のURLには、検索した言葉が入ります。IPアドレスは、海外からのアクセスと大量のアクセスを断るためにも使います。",
  );
  expect(policy).toHaveTextContent("最終更新日：2026年12月17日");
});
