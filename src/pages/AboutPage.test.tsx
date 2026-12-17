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
