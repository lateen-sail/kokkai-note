import { describe, expect, it } from "vitest";

import vercelConfig from "../vercel.json";

const NEW_ORIGIN = "https://kokkai-note.lateen-sail.dev";

// Vercel の source は path-to-regexp の書き方だが、ここで使う範囲は次の変換で正規表現として読める
const toPattern = (source: string) =>
  new RegExp(
    `^${source.replace("/:path(.*)?", "(?:/(.*))?").replace(":path", "")}$`,
  );

// クエリは、Vercel が転送先へそのまま足す
const findRedirect = (host: string, pathname: string) => {
  for (const { source, has, destination } of vercelConfig.redirects) {
    const match = toPattern(source).exec(pathname);
    if (match && has.every(({ value }) => value === host)) {
      return destination.replace(":path", match[1] ?? "");
    }
  }
  return undefined;
};

const isRewritten = (pathname: string) =>
  vercelConfig.rewrites.some(({ source }) => toPattern(source).test(pathname));

describe("vercel.json の転送", () => {
  it.each([
    ["kokkai-note.vercel.app", "/kokkai-note", "/"],
    ["kokkai-note.vercel.app", "/kokkai-note/", "/"],
    ["kokkai-note.vercel.app", "/kokkai-note/search", "/search"],
    ["kokkai-note.vercel.app", "/kokkai-note/meetings/1", "/meetings/1"],
    ["kokkai-note.vercel.app", "/", "/"],
    ["kokkai-note.vercel.app", "/meetings/1", "/meetings/1"],
    ["kokkai-note.lateen-sail.dev", "/kokkai-note/meetings/1", "/meetings/1"],
  ])(
    "[12203] %s%s を、1回で新しいURLへ転送する",
    (host, pathname, expected) => {
      expect(findRedirect(host, pathname)).toBe(`${NEW_ORIGIN}${expected}`);
    },
  );

  it.each([
    ["kokkai-note.lateen-sail.dev", "/"],
    ["kokkai-note.lateen-sail.dev", "/meetings/1"],
    ["kokkai-note-git-preview.vercel.app", "/"],
    ["kokkai-note-git-preview.vercel.app", "/meetings/1"],
  ])("[12203] %s%s は転送しない", (host, pathname) => {
    expect(findRedirect(host, pathname)).toBeUndefined();
  });
});

describe("vercel.json の書き換え", () => {
  it.each(["/", "/search", "/meetings/1", "/about", "/no-such-page"])(
    "[12202] %s は画面の HTML を返す",
    (pathname) => {
      expect(isRewritten(pathname)).toBe(true);
    },
  );

  it.each(["/data/no-such-file.json", "/assets/no-such-file.js"])(
    "[12204] %s は画面の HTML を返さない",
    (pathname) => {
      expect(isRewritten(pathname)).toBe(false);
    },
  );
});

describe("vercel.json の X-Robots-Tag", () => {
  const isHidden = (pathname: string) =>
    vercelConfig.headers.some(
      ({ source, headers }) =>
        toPattern(source).test(pathname) &&
        headers.some(
          ({ key, value }) =>
            key === "X-Robots-Tag" && value === "noindex, nofollow",
        ),
    );

  it.each(["/", "/meetings", "/about"])(
    "[12301] %s に noindex を付けない",
    (pathname) => {
      expect(isHidden(pathname)).toBe(false);
    },
  );

  it.each([
    "/search",
    "/meetings/122204024X00720261106",
    "/no-such-page",
    "/data/meetings.json",
  ])("[12302] %s に noindex を付ける", (pathname) => {
    expect(isHidden(pathname)).toBe(true);
  });
});
