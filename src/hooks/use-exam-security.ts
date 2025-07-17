"use client"

import { useEffect } from "react"
import { toast } from "react-hot-toast"

export function useExamSecurity() {
  useEffect(() => {
    const preventCopy = (e: ClipboardEvent) => {
      e.preventDefault()
      toast.error("Copying is disabled during the exam.")
    }

    const preventPaste = (e: ClipboardEvent) => {
      e.preventDefault()
      toast.error("Pasting is disabled during the exam.")
    }

    const preventContextMenu = (e: MouseEvent) => {
      e.preventDefault()
      toast("Right click is disabled", { icon: "🚫" })
    }

    const warnOnTabSwitch = () => {
      toast.error("Switched tabs or window. Exam monitoring active.")
    }

    window.addEventListener("copy", preventCopy)
    window.addEventListener("paste", preventPaste)
    window.addEventListener("contextmenu", preventContextMenu)
    window.addEventListener("blur", warnOnTabSwitch)

    return () => {
      window.removeEventListener("copy", preventCopy)
      window.removeEventListener("paste", preventPaste)
      window.removeEventListener("contextmenu", preventContextMenu)
      window.removeEventListener("blur", warnOnTabSwitch)
    }
  }, [])
}
