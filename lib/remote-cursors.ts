export type RemoteCursorPayload = {
  userId: string
  name: string
  color: string
  lineNumber: number
  column: number
}

/* eslint-disable @typescript-eslint/no-explicit-any */
type MonacoEditor = {
  addContentWidget: (widget: any) => void
  layoutContentWidget: (widget: any) => void
  removeContentWidget: (widget: any) => void
  getModel: () => {
    getLineCount: () => number
    getLineMaxColumn: (line: number) => number
  } | null
}

type CursorWidget = {
  getId: () => string
  getDomNode: () => HTMLElement
  getPosition: () => {
    position: { lineNumber: number; column: number } | null
    preference: number[]
  }
  dispose: () => void
  setIntended: (lineNumber: number, column: number, name: string, color: string) => void
  getIntended: () => { lineNumber: number; column: number }
}

function clampPosition(
  editor: MonacoEditor,
  lineNumber: number,
  column: number
) {
  const model = editor.getModel()
  if (!model) {
    return { lineNumber: Math.max(1, lineNumber), column: Math.max(1, column) }
  }
  const maxLine = model.getLineCount()
  const safeLine = Math.min(Math.max(1, lineNumber), maxLine)
  const maxCol = model.getLineMaxColumn(safeLine)
  return {
    lineNumber: safeLine,
    column: Math.min(Math.max(1, column), maxCol),
  }
}

function createCursorWidget(
  editor: MonacoEditor,
  userId: string,
  name: string,
  color: string,
  lineNumber: number,
  column: number
): CursorWidget {
  const id = `remote-cursor-active`
  let intended = { lineNumber, column }

  const root = document.createElement('div')
  root.className = 'remote-cursor'
  root.style.setProperty('--remote-cursor-color', color)

  const caret = document.createElement('div')
  caret.className = 'remote-cursor-caret'

  const label = document.createElement('div')
  label.className = 'remote-cursor-label'
  label.textContent = name
  label.style.backgroundColor = color

  root.appendChild(label)
  root.appendChild(caret)

  const widget: CursorWidget = {
    getId: () => id,
    getDomNode: () => root,
    getPosition: () => {
      const clamped = clampPosition(editor, intended.lineNumber, intended.column)
      return {
        position: clamped,
        preference: [0],
      }
    },
    setIntended: (nextLine, nextColumn, nextName, nextColor) => {
      intended = { lineNumber: nextLine, column: nextColumn }
      label.textContent = nextName
      label.style.backgroundColor = nextColor
      root.style.setProperty('--remote-cursor-color', nextColor)
    },
    getIntended: () => ({ ...intended }),
    dispose: () => {
      root.remove()
    },
  }

  return widget
}

/**
 * Shows only ONE remote caret — whoever edited/moved last.
 * Stale cursors from other users are removed immediately.
 */
export class RemoteCursorManager {
  private editor: MonacoEditor | null = null
  private widget: CursorWidget | null = null
  private activeUserId: string | null = null
  private localUserId: string | null = null
  private hideTimer: ReturnType<typeof setTimeout> | null = null
  private hideAfterMs = 2500

  attach(editor: MonacoEditor) {
    this.editor = editor
  }

  setLocalUserId(userId: string | null) {
    this.localUserId = userId
    if (userId && this.activeUserId === userId) {
      this.clear()
    }
  }

  upsert(payload: RemoteCursorPayload) {
    if (!this.editor) return
    if (!payload.userId || payload.userId === this.localUserId) return

    this.activeUserId = payload.userId
    this.resetHideTimer()

    if (this.widget) {
      this.widget.setIntended(
        payload.lineNumber,
        payload.column,
        payload.name,
        payload.color || '#3b82f6'
      )
      this.editor.layoutContentWidget(this.widget)
      return
    }

    this.widget = createCursorWidget(
      this.editor,
      payload.userId,
      payload.name,
      payload.color || '#3b82f6',
      payload.lineNumber,
      payload.column
    )
    this.editor.addContentWidget(this.widget)
  }

  /** Local user started editing — hide remote caret so only one cursor feels active. */
  hideForLocalEdit() {
    this.clear()
  }

  remove(userId: string) {
    if (this.activeUserId === userId) {
      this.clear()
    }
  }

  clear() {
    if (this.hideTimer) {
      clearTimeout(this.hideTimer)
      this.hideTimer = null
    }
    if (this.widget && this.editor) {
      this.editor.removeContentWidget(this.widget)
      this.widget.dispose()
    }
    this.widget = null
    this.activeUserId = null
  }

  relayoutAll() {
    if (!this.editor || !this.widget) return
    this.editor.layoutContentWidget(this.widget)
  }

  private resetHideTimer() {
    if (this.hideTimer) clearTimeout(this.hideTimer)
    this.hideTimer = setTimeout(() => {
      this.clear()
    }, this.hideAfterMs)
  }
}
