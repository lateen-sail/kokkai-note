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
  children: ReactNode;
};

// 長い本文を最初の行だけに切り、「続きを見る」で全文を出す（FR-020）。
// 切れているかは描いた後の高さでしか分からないため、本文の高さと見えている高さを比べる
export function Collapsible({ lines, children }: CollapsibleProps) {
  const contentId = useId();
  const contentRef = useRef<HTMLParagraphElement>(null);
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

  return (
    <>
      <p
        ref={contentRef}
        id={contentId}
        tabIndex={-1}
        style={{ "--lines": lines } as CSSProperties}
        className={isOpen ? "outline-none" : "line-clamp-(--lines)"}
      >
        {children}
      </p>
      {isClamped && !isOpen ? (
        // 押せる領域を 2.75rem にし、広げた分は負の余白で戻して見た目の間隔を保つ（DESIGN.md 6-5）。
        // フォーカスの枠は、本文に重ならないよう ::after で文字の周りに描く。
        // 発言カードの中では、カード全体のリンクより上に出す
        <button
          type="button"
          aria-expanded="false"
          aria-controls={contentId}
          onClick={open}
          className="relative z-10 -mx-1 -mt-2 -mb-3 flex min-h-11 items-center px-1 text-caption text-subtle-foreground underline-offset-4 after:absolute after:inset-x-0 after:inset-y-2.5 after:rounded-sm hover:underline focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
        >
          続きを見る
        </button>
      ) : null}
    </>
  );
}
