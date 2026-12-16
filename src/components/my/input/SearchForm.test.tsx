import { screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { renderWithProviders } from "@/test/render";

import { SearchForm } from "./SearchForm";

it("[11603] 案内と読み上げの名前は、キーワードだけにする", async () => {
  renderWithProviders(<SearchForm />);

  expect(
    await screen.findByRole("searchbox", { name: "キーワードで検索" }),
  ).toHaveAttribute("placeholder", "キーワード");
});
