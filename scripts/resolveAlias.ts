import { registerHooks } from "node:module";

// Node は TypeScript を型を消して動かすが、tsconfig の paths と拡張子のない import は解決しない。
// アプリのコード（src/）を読むスクリプトのために、@/ を src/ に、拡張子のない import を .ts に読み替える
const SRC = new URL("../src/", import.meta.url);

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      return nextResolve(
        new URL(`${specifier.slice(2)}.ts`, SRC).href,
        context,
      );
    }
    return nextResolve(specifier, context);
  },
});
