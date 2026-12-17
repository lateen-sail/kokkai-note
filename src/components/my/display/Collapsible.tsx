import {
  type CSSProperties,
  type ReactNode,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";

type CollapsibleProps = {
  lines: number;
  // 文末に続ける要素。折りたたんでいる間は「続きを読む」の横に出す
  trailing?: ReactNode;
  children: ReactNode;
};

// 幅を持たず、前後での改行だけを禁じる文字。文末の文字と trailing を同じ行に置く
const WORD_JOINER = "\u2060";

// 長い本文を最初の行だけに切り、「続きを読む」で全文を出す（FR-013）。
// 切れているかは描いた後の高さでしか分からないため、本文の高さと見えている高さを比べる
export function Collapsible({ lines, trailing, children }: CollapsibleProps) {
  const contentId = useId();
  const contentRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isClamped, setIsClamped] = useState(false);

  useLayoutEffect(() => {
    const content = contentRef.current;
    if (content === null || isOpen) return;
    const measure = () => {
      setIsClamped(content.scrollHeight > content.clientHeight);
    };
    measure();
    // 画面の幅が変わると行数も変わるため、大きさの変化で測り直す
    const observer = new ResizeObserver(measure);
    observer.observe(content);
    return () => {
      observer.disconnect();
    };
  }, [isOpen]);

  // ボタンは開くと消えるため、キーボードで読む人が見失わないよう本文へフォーカスを移す
  function open() {
    flushSync(() => {
      setIsOpen(true);
    });
    contentRef.current?.focus();
  }

  const isCollapsed = isClamped && !isOpen;

  return (
    <>
      {/* 端の要素のフォーカスの枠が切れないよう、左右に余白を取る */}
      <div
        ref={contentRef}
        id={contentId}
        tabIndex={-1}
        style={{ "--lines": lines } as CSSProperties}
        className={`-mx-1 px-1 ${isOpen ? "outline-none" : "line-clamp-(--lines)"}`}
      >
        <p>
          {children}
          {trailing === undefined ? null : (
            <>
              {/* 本文をコピーしたときに、見えない文字が混ざらないようにする */}
              <span className="select-none">{WORD_JOINER}</span>
              {/* 隠すと本文の高さが変わり、折りたたみの判定が揺れるため、場所は残す */}
              <span
                aria-hidden={isCollapsed}
                className={`ml-2 ${isCollapsed ? "invisible" : ""}`}
              >
                {trailing}
              </span>
            </>
          )}
        </p>
      </div>
      {isCollapsed ? (
        <div className="flex items-baseline gap-3">
          <button
            type="button"
            aria-expanded="false"
            aria-controls={contentId}
            onClick={open}
            className="relative z-10 -my-2 inline-flex min-h-11 items-center rounded-sm text-label font-bold text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            続きを読む
          </button>
          {trailing}
        </div>
      ) : null}
    </>
  );
}
