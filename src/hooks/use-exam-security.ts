"use client";

import { useEffect } from "react";
import { toast } from "react-hot-toast";

export function useExamSecurity() {
  useEffect(() => {
    const preventCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      toast.error("Copying is disabled during the exam.");
    };

    const preventPaste = (e: ClipboardEvent) => {
      e.preventDefault();
      toast.error("Pasting is disabled during the exam.");
    };

    const preventContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      toast("Right click is disabled", { icon: "🚫" });
    };

    const warnOnTabSwitch = () => {
      toast.error("Switched tabs or window. Exam monitoring active.");
    };

    const preventScreenshotDesktop = (e: KeyboardEvent) => {
      if (
        e.key === "PrintScreen" || 
        (e.metaKey && e.shiftKey && (e.key === "3" || e.key === "4")) ||
        (e.ctrlKey && e.altKey && e.key === "s") ||
        (e.ctrlKey && e.shiftKey && e.key === "s")
      ) {
        e.preventDefault();
        toast.error("Screenshots are disabled during the exam.");
      }
    };

    const warnOnPotentialMobileScreenshot = () => {
      if (document.visibilityState === "hidden") {
        toast.error("Potential screenshot detected. Exam monitoring active.");
      }
    };

    let touchCount = 0;
    const touchThreshold = 2; 
    const touchTimeFrame = 500;
    let lastTouchTime = 0;

    const detectRapidTouch = (e: TouchEvent) => {
      const currentTime = Date.now();
      if (currentTime - lastTouchTime < touchTimeFrame) {
        touchCount++;
        if (touchCount >= touchThreshold) {
          toast.error("Rapid touch detected. Screenshots are not allowed.");
          touchCount = 0;
        }
      } else {
        touchCount = 1;
      }
      lastTouchTime = currentTime;
    };

    window.addEventListener("copy", preventCopy);
    window.addEventListener("paste", preventPaste);
    window.addEventListener("contextmenu", preventContextMenu);
    window.addEventListener("blur", warnOnTabSwitch);
    window.addEventListener("keydown", preventScreenshotDesktop);
    document.addEventListener("visibilitychange", warnOnPotentialMobileScreenshot);
    window.addEventListener("touchstart", detectRapidTouch);

    return () => {
      window.removeEventListener("copy", preventCopy);
      window.removeEventListener("paste", preventPaste);
      window.removeEventListener("contextmenu", preventContextMenu);
      window.removeEventListener("blur", warnOnTabSwitch);
      window.removeEventListener("keydown", preventScreenshotDesktop);
      document.removeEventListener("visibilitychange", warnOnPotentialMobileScreenshot);
      window.removeEventListener("touchstart", detectRapidTouch);
    };
  }, []);
}