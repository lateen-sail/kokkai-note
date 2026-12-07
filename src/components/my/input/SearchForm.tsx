import { useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import type { SubmitEvent } from "react";

type SearchFormProps = {
  defaultQuery?: string;
};

// 検索の処理は #22 で作る。ここでは検索結果の画面へ語を渡すだけ
export function SearchForm({ defaultQuery }: SearchFormProps) {
  const navigate = useNavigate();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = new FormData(event.currentTarget).get("q");
    if (typeof query !== "string" || query.trim() === "") return;
    void navigate({ to: "/search", search: { q: query.trim() } });
  }

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className="flex items-center gap-2 rounded-full bg-muted px-3 text-subtle-foreground transition-shadow focus-within:ring-2 focus-within:ring-ring"
    >
      <Search className="size-4 shrink-0" aria-hidden="true" />
      <input
        type="search"
        name="q"
        autoComplete="off"
        defaultValue={defaultQuery}
        placeholder="キーワード、議員名"
        aria-label="キーワード、議員名で検索"
        className="h-10 w-full bg-transparent text-body-sm text-foreground outline-none placeholder:text-subtle-foreground"
      />
    </form>
  );
}
