import { useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';

const KEY = 'vimetric.tableHeight';
const MIN = 240;

/**
 * Khung có thể kéo giãn chiều cao: rê chuột vào góc dưới phải rồi kéo lên xuống.
 * Chiều cao người dùng kéo được nhớ lại cho lần mở sau. `children` nhận chiều cao hiện tại để bảng tính vùng cuộn.
 */
export function ResizableBox({ fit, children }: { fit: string; children: (height: number) => ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const saved = Number(localStorage.getItem(KEY));
  const [height, setHeight] = useState(saved >= MIN ? saved : 440);
  const [custom, setCustom] = useState(saved >= MIN);
  // Chưa ai kéo: lấp đầy phần màn hình còn lại dưới vị trí của khung, để tay kéo luôn nằm trong tầm nhìn.
  // `fit` đổi khi nội dung phía trên khung đổi (thêm cảnh báo, ghi chú múi giờ) làm khung bị đẩy xuống.
  useLayoutEffect(() => {
    const refit = () => {
      if (custom || !box.current) return;
      setHeight(Math.max(MIN, Math.round(window.innerHeight - box.current.getBoundingClientRect().top - 24)));
    };
    refit();
    window.addEventListener('resize', refit);
    return () => window.removeEventListener('resize', refit);
  }, [custom, fit]);
  const drag = useRef<{ startY: number; startHeight: number } | null>(null);
  const max = () => Math.max(MIN, window.innerHeight * 3);

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { startY: e.clientY, startHeight: height };
    setCustom(true);
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    setHeight(Math.min(max(), Math.max(MIN, Math.round(drag.current.startHeight + e.clientY - drag.current.startY))));
  };
  const onUp = () => {
    if (drag.current) localStorage.setItem(KEY, String(height));
    drag.current = null;
  };

  return (
    <div ref={box} data-testid="resizable-box" style={{ position: 'relative', height }}>
      {children(height)}
      <div
        title="Kéo để đổi chiều cao bảng"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        style={{ position: 'absolute', right: 0, bottom: 0, width: 20, height: 20, cursor: 'ns-resize', touchAction: 'none', zIndex: 5, display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end' }}
      >
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" style={{ color: '#8c8c8c' }}>
          <path d="M13 3 3 13M13 8 8 13M13 12.5 12.5 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        </svg>
      </div>
    </div>
  );
}
