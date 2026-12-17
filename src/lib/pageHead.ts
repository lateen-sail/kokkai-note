type PageHeadOptions = {
  // 省くと、ホームの題にする
  title?: string;
  description?: string;
  isIndexed: boolean;
};

type PageHead = (options: PageHeadOptions) => {
  meta: { title?: string; name?: string; content?: string }[];
};

const SITE_NAME = "国会ノート";
const HOME_TITLE = `${SITE_NAME} - 国会の発言をテーマから読む`;

// 画面ごとの題と説明文。検索エンジンに載せない画面には noindex を付ける（NFR-021）。
// リンクの先の巡回で国会会議録APIへの問い合わせを増やさないよう、nofollow も付ける
export const pageHead: PageHead = ({ title, description, isIndexed }) => ({
  meta: [
    { title: title === undefined ? HOME_TITLE : `${title} - ${SITE_NAME}` },
    ...(description === undefined
      ? []
      : [{ name: "description", content: description }]),
    ...(isIndexed ? [] : [{ name: "robots", content: "noindex, nofollow" }]),
  ],
});
