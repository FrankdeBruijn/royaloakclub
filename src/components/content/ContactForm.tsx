"use client"

import { useState } from 'react'

// Contactformulier: gebruikt de bestaande feedback-API (opslag + mail naar de beheerder).
export default function ContactForm() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!message.trim()) { setError('Please enter a message.'); return }
    setState('sending')
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: message.trim(),
          context: `Contact form — ${name.trim() || 'no name'}${email.trim() ? ` <${email.trim()}>` : ''}`.slice(0, 500),
          honeypot,
        }),
      })
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Sending failed')
      setState('sent')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sending failed')
      setState('idle')
    }
  }

  if (state === 'sent') {
    return <p className="text-sm text-[#444] bg-[#F8F6F2] border border-[#E8E2D9] rounded-lg p-5">Thank you — your message has been sent.</p>
  }

  const input = 'w-full border border-[#E8E2D9] bg-white px-4 py-3 text-sm focus:outline-none focus:border-[#C9A84C]'
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <input className={input} placeholder="Your name" value={name} onChange={e => setName(e.target.value)} maxLength={100} />
        <input className={input} type="email" placeholder="Your e-mail address (optional)" value={email} onChange={e => setEmail(e.target.value)} maxLength={150} />
      </div>
      <textarea className={`${input} min-h-[140px]`} placeholder="Your message" value={message} onChange={e => setMessage(e.target.value)} maxLength={5000} />
      <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" value={honeypot} onChange={e => setHoneypot(e.target.value)} />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button type="submit" disabled={state === 'sending'}
        className="px-8 py-3 bg-[#1A1A1A] text-white text-[11px] tracking-[0.2em] uppercase hover:bg-[#C9A84C] transition-colors disabled:opacity-50">
        {state === 'sending' ? 'Sending…' : 'Send message'}
      </button>
    </form>
  )
}
