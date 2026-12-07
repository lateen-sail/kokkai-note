import { screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { renderWithProviders } from "@/test/render";

import { NotFoundPage } from "./NotFoundPage";

it("[1503] 見つからないことを伝える文と、ホームへのリンクを表示する", async () => {
  renderWithProviders(<NotFoundPage />);

  expect(
    await screen.findByRole("heading", { name: "ページが見つかりません" }),
  ).toBeInTheDocument();
  expect(
    screen.getByText("URL を確かめるか、ホームから探してください"),
  ).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "ホームに戻る" })).toHaveAttribute(
    "href",
    "/",
  );
});
