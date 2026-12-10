"use client"

import { useStore } from "@/store/use-store"
import { PROGRAMMING_LANGUAGES } from "@/lib/constants"
import { emitLanguageChange } from "@/lib/socket"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"

export function LanguageSelector({ className }: { className?: string }) {
  const { currentRoom, updateRoomLanguage } = useStore()

  const handleLanguageChange = (language: string) => {
    if (!currentRoom) return
    const languageName =
      PROGRAMMING_LANGUAGES.find((lang) => lang.id === language)?.name ||
      language
    updateRoomLanguage(language)
    emitLanguageChange(currentRoom.id, language)
    toast.success(`Language · ${languageName}`)
  }

  if (!currentRoom) return null

  return (
    <Select value={currentRoom.language} onValueChange={handleLanguageChange}>
      <SelectTrigger
        className={className ?? "w-[140px]"}
        aria-label="Programming language"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {PROGRAMMING_LANGUAGES.map((lang) => (
          <SelectItem key={lang.id} value={lang.id}>
            {lang.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
