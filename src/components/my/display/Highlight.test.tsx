import { render } from "@testing-library/react";
import { expect, it } from "vitest";

import { THEMES } from "@/lib/themes";

import { Highlight } from "./Highlight";

const theme = THEMES[0];
if (!theme) throw new Error("テーマの定義がない");

it("[1902] 一致した語だけを mark で囲み、残りの文字は原文のまま残す", () => {
  const text = "物価の上昇に賃金が追いつかない。賃金の見通しを伺う。";
  const { container } = render(
    <Highlight text={text} words={["賃金"]} theme={theme} />,
  );

  const marks = container.querySelectorAll("mark");
  expect([...marks].map((mark) => mark.textContent)).toEqual(["賃金", "賃金"]);
  expect(container.textContent).toBe(text);
});

it("[1902] マーカーはテーマの面の色で引く", () => {
  const { container } = render(
    <Highlight text="子育ての支援" words={["子育て"]} theme={theme} />,
  );

  const mark = container.querySelector("mark");
  expect(mark?.getAttribute("style")).toContain(`--color-theme-${theme.id})`);
});

it("[1902] テーマがないときは蛍光ペンの色で引く", () => {
  const { container } = render(
    <Highlight text="子育ての支援" words={["子育て"]} />,
  );

  expect(container.querySelector("mark")?.getAttribute("style")).toContain(
    "--color-highlight)",
  );
});

it("[1902] 重なる語は長い語を優先し、記号を含む語もそのまま探す", () => {
  const { container } = render(
    <Highlight
      text="最低賃金と賃金、(仮)の案"
      words={["賃金", "最低賃金", "(仮)", ""]}
    />,
  );

  const marks = container.querySelectorAll("mark");
  expect([...marks].map((mark) => mark.textContent)).toEqual([
    "最低賃金",
    "賃金",
    "(仮)",
  ]);
});

it("[1902] 語がないときは mark を付けない", () => {
  const { container } = render(<Highlight text="本文" words={[]} />);

  expect(container.querySelector("mark")).toBeNull();
  expect(container.textContent).toBe("本文");
});
