# 国会ノート

10のテーマから国会の発言を探し、会議を質問と答弁の会話の形で読めるようにするアプリ。

https://kokkai-note.lateen-sail.dev

## 必要な環境

- Node.js：`package.json` の `engines` の版
- pnpm：`package.json` の `packageManager` の版

## 起動方法

```sh
pnpm install
cp .env.example .env.local
pnpm dev
```

http://localhost:5173/

## コマンド

| コマンド         | 内容                                            |
| ---------------- | ----------------------------------------------- |
| `pnpm dev`       | 開発サーバーを起動する                          |
| `pnpm build`     | 本番用にビルドする                              |
| `pnpm start`     | ビルドした結果を本番と同じ状態で動かす          |
| `pnpm data`      | 毎日のデータを作る。`dev` と `build` の前に動く |
| `pnpm lint`      | ESLint を実行する                               |
| `pnpm typecheck` | 型検査を実行する                                |
| `pnpm test`      | 単体テストを実行する                            |
| `pnpm test:e2e`  | E2Eテストを実行する                             |
| `pnpm test:a11y` | アクセシビリティを検査する                      |
| `pnpm test:vrt`  | 画面の見た目を基準の画像と比べる。CI だけで動く |
| `pnpm format`    | 書式を整える                                    |

## 毎日のデータ

テーマの発言数、テーマごとの新しい発言、最近の会議は、ビルドのときに `pnpm data` で作り、`public/data/` から静的ファイルとして配る。`public/data/` は Git に入れない。

| ビルド環境        | 取得元                                                                |
| ----------------- | --------------------------------------------------------------------- |
| Production        | 国会会議録検索システムの検索用API。1件ずつ、前の応答から3秒以上空ける |
| Preview・CI・手元 | `fixtures/` の見本のデータ                                            |

- 毎日、日本時間の5時ごろに `.github/workflows/refresh-data.yml` が Vercel の Deploy Hook を呼び、本番を作り直す。Actions の画面の「Run workflow」でも動かせる。
- Deploy Hook の URL は、GitHub の Secret `VERCEL_DEPLOY_HOOK_URL` に入れる。
- 1件でも取得に失敗するとビルドが失敗し、前の日のデータの配信が続く。
- 60日のあいだリポジトリに動きがないと、GitHub が定期の実行を止める。止まったら Actions の画面で有効に戻す。

## 環境変数

| 名前                   | 内容                                         |
| ---------------------- | -------------------------------------------- |
| `VITE_KOKKAI_API_BASE` | 国会会議録検索システムの検索用APIのベースURL |
