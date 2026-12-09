import { render } from "@testing-library/react";
import { expect, it } from "vitest";

import { SpeechCardSkeleton } from "@/components/my/feedback/SpeechCardSkeleton";

it("[2302] 指定した数だけ、カードの形のスケルトンを読み上げから隠して並べる", () => {
  const { container } = render(
    <ul>
      <SpeechCardSkeleton count={3} />
    </ul>,
  );

  const items = container.querySelectorAll("li");
  expect(items).toHaveLength(3);
  for (const item of items) {
    expect(item).toHaveAttribute("aria-hidden", "true");
    expect(item).toHaveAttribute("data-slot", "speech-card-skeleton");
  }
});
