import { cn } from "@/utils";
import { useCallback, useEffect, useRef, useState } from "react";
import { CircleCheckBig, X } from "lucide-react";

type ToastProps = {
  message: string;
  type: "SUCCESS" | "ERROR";
  onClose: () => void;
};

const ANIMATION_DURATION = 300;

const Toast = ({ message, type, onClose }: ToastProps) => {
  const [visible, setVisible] = useState(false);

  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handleClose = useCallback(() => {
    if (closeTimer.current !== null) return;

    setVisible(false);
    closeTimer.current = setTimeout(onClose, ANIMATION_DURATION);
  }, [onClose]);

  useEffect(() => {
    const enter = requestAnimationFrame(() => setVisible(true));
    const timer = setTimeout(handleClose, 5000);

    return () => {
      cancelAnimationFrame(enter);
      clearTimeout(timer);
      if (closeTimer.current !== null) {
        clearTimeout(closeTimer.current);
        closeTimer.current = null;
      }
    };
  }, [handleClose]);

  const styles = type === "SUCCESS" ? "border-success/40 text-success" : "border-error/40 text-error";

  return (
    <button
      type="button"
      onClick={handleClose}
      className={cn("fixed top-5 right-5 z-50 max-w-[calc(100vw-2.5rem)] rounded-lg border bg-surface motion-safe:transition motion-safe:duration-300 px-5 py-4 text-left shadow-xl", styles, visible ? "translate-x-0 opacity-100" : "translate-x-full opacity-0")}
    >
      <div className="flex items-center gap-3">
        <span className="text-lg">{type === "SUCCESS" ? <CircleCheckBig /> : <X />}</span>
        <p className="font-medium">{message}</p>
      </div>
    </button>
  );
};

export default Toast;
