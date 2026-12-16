"use client"

import { useEffect, useRef, useState } from 'react'
import { sanitizeHtml } from '@/lib/format'

// Eenvoudige rich-text-editor (contentEditable, geen externe dependency).
// Generiek: <RichText value={html} onChange={setHtml} />. De uitvoer is altijd opgeschoond
// met sanitizeHtml en een lege editor geeft '' terug.

type Props = {
  value: string
  onChange: (html: string) => void
  placeholder?: string
  minHeight?: number
  className?: string
}

const BTN = 'px-3 py-1.5 text-[11px] border border-[#E8E2D9] bg-white text-[#555] hover:border-[#C9A84C] hover:text-[#C9A84C] transition-colors'

function clean(html: string): string {
  const out = sanitizeHtml(html).trim()
  // Een lege editor laat vaak <br> of <p><br></p> achter.
  return out.replace(/<(p|div)>(<br\s*\/?>|\s|&nbsp;)*<\/\1>|<br\s*\/?>/gi, '').trim() === '' ? '' : out
}

export default function RichText({ value, onChange, placeholder, minHeight = 200, className = '' }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const lastEmitted = useRef<string>('')
  const savedRange = useRef<Range | null>(null)
  const [linkOpen, setLinkOpen] = useState(false)
  const [linkUrl, setLinkUrl] = useState('')
  const [source, setSource] = useState(false)

  // Alleen de editor bijwerken als de waarde van buiten verandert (niet bij eigen typen),
  // anders springt de cursor.
  useEffect(() => {
    if (!ref.current) return
    if (value !== lastEmitted.current) {
      ref.current.innerHTML = sanitizeHtml(value)
      lastEmitted.current = value
    }
  }, [value, source])

  function emit() {
    if (!ref.current) return
    const html = clean(ref.current.innerHTML)
    lastEmitted.current = html
    onChange(html)
  }

  function exec(cmd: string, arg?: string) {
    ref.current?.focus()
    document.execCommand('defaultParagraphSeparator', false, 'p')
    document.execCommand(cmd, false, arg)
    emit()
  }

  function rememberSelection() {
    const sel = window.getSelection()
    if (sel && sel.rangeCount && ref.current?.contains(sel.anchorNode)) savedRange.current = sel.getRangeAt(0).cloneRange()
  }

  function openLink() {
    rememberSelection()
    setLinkUrl('https://')
    setLinkOpen(true)
  }

  function applyLink() {
    const url = linkUrl.trim()
    setLinkOpen(false)
    if (!/^(https?:\/\/|mailto:|\/)/i.test(url)) return
    ref.current?.focus()
    const sel = window.getSelection()
    if (sel && savedRange.current) { sel.removeAllRanges(); sel.addRange(savedRange.current) }
    if (sel && sel.isCollapsed) document.execCommand('insertHTML', false, `<a href="${url.replace(/"/g, '&quot;')}">${url.replace(/</g, '&lt;')}</a>`)
    else document.execCommand('createLink', false, url)
    emit()
  }

  function onPaste(e: React.ClipboardEvent) {
    e.preventDefault()
    const html = e.clipboardData.getData('text/html')
    if (html) document.execCommand('insertHTML', false, sanitizeHtml(html).replace(/\sstyle="[^"]*"/gi, '').replace(/\sclass="[^"]*"/gi, ''))
    else document.execCommand('insertText', false, e.clipboardData.getData('text/plain'))
    emit()
  }

  return (
    <div className={className}>
      <div className="flex flex-wrap gap-1 mb-2">
        {!source && (
          <>
            <button type="button" className={`${BTN} font-bold`} onMouseDown={e => e.preventDefault()} onClick={() => exec('bold')} title="Bold">B</button>
            <button type="button" className={`${BTN} italic`} onMouseDown={e => e.preventDefault()} onClick={() => exec('italic')} title="Italic">I</button>
            <button type="button" className={BTN} onMouseDown={e => e.preventDefault()} onClick={() => exec('formatBlock', 'h2')} title="Heading">H2</button>
            <button type="button" className={BTN} onMouseDown={e => e.preventDefault()} onClick={() => exec('formatBlock', 'h3')} title="Subheading">H3</button>
            <button type="button" className={BTN} onMouseDown={e => e.preventDefault()} onClick={() => exec('formatBlock', 'p')} title="Paragraph">P</button>
            <button type="button" className={BTN} onMouseDown={e => e.preventDefault()} onClick={() => exec('insertUnorderedList')} title="Bulleted list">• List</button>
            <button type="button" className={BTN} onMouseDown={e => e.preventDefault()} onClick={openLink} title="Link">Link</button>
            <button type="button" className={BTN} onMouseDown={e => e.preventDefault()} onClick={() => exec('unlink')} title="Remove link">Unlink</button>
            <button type="button" className={BTN} onMouseDown={e => e.preventDefault()} onClick={() => exec('removeFormat')} title="Clear formatting">Clear</button>
          </>
        )}
        <button type="button" className={`${BTN} ml-auto`} onClick={() => { setSource(s => !s) }}>{source ? 'Visual' : 'HTML'}</button>
      </div>

      {linkOpen && !source && (
        <div className="flex gap-2 mb-2">
          <input value={linkUrl} onChange={e => setLinkUrl(e.target.value)} autoFocus
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); applyLink() } if (e.key === 'Escape') setLinkOpen(false) }}
            placeholder="https://…" className="flex-1 px-3 py-2 border border-[#E8E2D9] focus:border-[#C9A84C] outline-none bg-[#FAFAF8] text-sm" />
          <button type="button" onClick={applyLink} className={BTN}>Apply</button>
          <button type="button" onClick={() => setLinkOpen(false)} className={BTN}>Cancel</button>
        </div>
      )}

      {source ? (
        <textarea value={value} onChange={e => { lastEmitted.current = e.target.value; onChange(e.target.value) }}
          style={{ minHeight }} spellCheck={false}
          className="w-full px-4 py-3 border border-[#E8E2D9] focus:border-[#C9A84C] outline-none bg-[#FAFAF8] text-[#1A1A1A] font-mono text-xs resize-y" />
      ) : (
        <div
          ref={ref}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          data-placeholder={placeholder || ''}
          onInput={emit}
          onBlur={emit}
          onPaste={onPaste}
          style={{ minHeight }}
          className="rte w-full px-4 py-3 border border-[#E8E2D9] focus:border-[#C9A84C] outline-none bg-[#FAFAF8] text-[#1A1A1A] text-sm leading-relaxed transition-colors
            empty:before:content-[attr(data-placeholder)] empty:before:text-[#CCC]
            [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:my-3 [&_h3]:font-serif [&_h3]:text-xl [&_h3]:my-2
            [&_p]:my-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:my-2 [&_a]:text-[#C9A84C] [&_a]:underline"
        />
      )}
    </div>
  )
}
