export type RemoteCursorPayload = {
  userId: string
  name: string
  color: string
  lineNumber: number
  column: number
}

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
  const id = `remote-cursor-${userId}`
  let intended = { lineNumber, column }
  let displayName = name
  let displayColor = color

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
        preference: [0], // ContentWidgetPositionPreference.EXACT
      }
    },
    setIntended: (nextLine, nextColumn, nextName, nextColor) => {
      intended = { lineNumber: nextLine, column: nextColumn }
      displayName = nextName
      displayColor = nextColor
      label.textContent = displayName
      label.style.backgroundColor = displayColor
      root.style.setProperty('--remote-cursor-color', displayColor)
    },
    getIntended: () => ({ ...intended }),
    dispose: () => {
      root.remove()
    },
  }

  return widget
}

export class RemoteCursorManager {
  private editor: MonacoEditor | null = null
  private widgets = new Map<string, CursorWidget>()
  private localUserId: string | null = null

  attach(editor: MonacoEditor) {
    this.editor = editor
  }

  setLocalUserId(userId: string | null) {
    this.localUserId = userId
    if (userId) {
      this.remove(userId)
    }
  }

  upsert(payload: RemoteCursorPayload) {
    if (!this.editor) return
    if (!payload.userId || payload.userId === this.localUserId) return

    const existing = this.widgets.get(payload.userId)
    if (existing) {
      existing.setIntended(
        payload.lineNumber,
        payload.column,
        payload.name,
        payload.color || '#3b82f6'
      )
      this.editor.layoutContentWidget(existing)
      return
    }

    const widget = createCursorWidget(
      this.editor,
      payload.userId,
      payload.name,
      payload.color || '#3b82f6',
      payload.lineNumber,
      payload.column
    )
    this.widgets.set(payload.userId, widget)
    this.editor.addContentWidget(widget)
  }

  remove(userId: string) {
    const widget = this.widgets.get(userId)
    if (!widget) return
    if (this.editor) {
      this.editor.removeContentWidget(widget)
    }
    widget.dispose()
    this.widgets.delete(userId)
  }

  clear() {
    for (const [userId] of [...this.widgets]) {
      this.remove(userId)
    }
  }

  /** Re-clamp intended positions against the latest document (after code sync). */
  relayoutAll() {
    if (!this.editor) return
    for (const widget of this.widgets.values()) {
      this.editor.layoutContentWidget(widget)
    }
  }
}
