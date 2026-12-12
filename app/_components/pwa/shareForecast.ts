export type ShareForecastPayload = {
  title: string
  text: string
  url: string
}

export type ShareForecastResult =
  | {
      ok: true
      method: 'native' | 'clipboard'
    }
  | {
      ok: false
      method: 'native' | 'clipboard' | 'none'
      cancelled?: boolean
    }

type ShareNavigator = {
  share?: (data: ShareData) => Promise<void>
  clipboard?: {
    writeText?: (text: string) => Promise<void>
  }
}

type ShareDependencies = {
  navigator?: ShareNavigator | null
  document?: Document | null
}

function isAbortError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  return (error as { name?: unknown }).name === 'AbortError'
}

function copyWithExecCommand(text: string, doc: Document): boolean {
  if (typeof doc.createElement !== 'function' || !doc.body) {
    return false
  }

  const textarea = doc.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  doc.body.appendChild(textarea)
  textarea.select()

  try {
    return typeof doc.execCommand === 'function' && doc.execCommand('copy')
  } catch {
    return false
  } finally {
    doc.body.removeChild(textarea)
  }
}

export async function shareForecast(
  payload: ShareForecastPayload,
  deps: ShareDependencies = {}
): Promise<ShareForecastResult> {
  const nav =
    deps.navigator !== undefined
      ? deps.navigator
      : typeof navigator !== 'undefined'
        ? (navigator as ShareNavigator)
        : null
  const doc =
    deps.document !== undefined
      ? deps.document
      : typeof document !== 'undefined'
        ? document
        : null

  if (nav && typeof nav.share === 'function') {
    try {
      await nav.share({
        title: payload.title,
        text: payload.text,
        url: payload.url,
      })
      return { ok: true, method: 'native' }
    } catch (error) {
      if (isAbortError(error)) {
        return { ok: false, method: 'native', cancelled: true }
      }
      // Fall through to clipboard fallback when native share is unavailable or denied.
    }
  }

  if (nav?.clipboard && typeof nav.clipboard.writeText === 'function') {
    try {
      await nav.clipboard.writeText(payload.url)
      return { ok: true, method: 'clipboard' }
    } catch {
      // Fall through to execCommand fallback.
    }
  }

  if (doc && copyWithExecCommand(payload.url, doc)) {
    return { ok: true, method: 'clipboard' }
  }

  return { ok: false, method: 'none' }
}
