import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { SourceLink } from "./SourceLink";

const HREF = "https://kokkai.ndl.go.jp/txt/121704024X00320261008/5";

it("[11715] 原文を新しいタブで開き、共通のアイコンを付ける", () => {
  const { container } = render(<SourceLink href={HREF} target="speech" />);

  const link = screen.getByRole("link", {
    name: "原文（新しいタブで開きます）",
  });
  expect(link).toHaveAttribute("href", HREF);
  expect(link).toHaveAttribute("target", "_blank");
  expect(link).toHaveAttribute("rel", "noopener noreferrer");
  expect(
    container.querySelector(".lucide-square-arrow-up-right-exit"),
  ).toBeInTheDocument();
});

it("[11713] 会議の原文は、画面の文を「原文」のまま、読み上げの名前を「会議録の原文」にする", () => {
  render(<SourceLink href={HREF} target="meeting" />);

  const link = screen.getByRole("link", {
    name: "会議録の原文（新しいタブで開きます）",
  });
  expect(link).toHaveTextContent(/^原文/);
});
