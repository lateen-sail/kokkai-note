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

// 長い本文を最初の行だけに切り、「続きを読む」で全文を出す（FR-013）。
// 切れているかは描いた後の高さでしか分からないため、本文の高さと見えている高さを比べる
export function Collapsible({ lines, children }: CollapsibleProps) {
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

  return (
    <>
      <div
        ref={contentRef}
        id={contentId}
        tabIndex={-1}
        style={{ "--lines": lines } as CSSProperties}
        className={isOpen ? "outline-none" : "line-clamp-(--lines)"}
      >
        {children}
      </div>
      {isClamped && !isOpen ? (
        <button
          type="button"
          aria-expanded="false"
          aria-controls={contentId}
          onClick={open}
          className="relative z-10 -my-2 inline-flex min-h-11 items-center rounded-sm text-label font-bold text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          続きを読む
        </button>
      ) : null}
    </>
  );
}
