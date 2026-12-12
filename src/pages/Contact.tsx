import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Check, Copy, MessageCircle } from 'lucide-react';
import { SplitText } from '../components/fx/SplitText';
import { Obj3D } from '../components/fx/Obj3D';
import { PointerParallax } from '../components/fx/PointerParallax';
import { Magnetic } from '../components/fx/Magnetic';
import { Arrow } from '../components/fx/Arrow';
import { burst } from '../components/fx/burst';
import { personal } from '../data/personal';
import { useDocTitle } from '../hooks/useDocTitle';

type Status = 'idle' | 'sending' | 'sent' | 'error';
const ENDPOINT = '/api/contact';
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function Contact() {
  useDocTitle('Contact');
  const [open, setOpen] = useState(false);
  const [v, setV] = useState({ name: '', email: '', message: '' });
  const [hp, setHp] = useState('');                    // honeypot — real visitors never see or fill it
  const [errMsg, setErrMsg] = useState('');
  const [err, setErr] = useState<Partial<typeof v>>({});
  const [status, setStatus] = useState<Status>('idle');
  const [copied, setCopied] = useState<'ok' | 'fail' | null>(null);
  const openBtn = useRef<HTMLButtonElement>(null);
  const toggleEnvelope = (next: boolean) => {
    setOpen(next);
    if (next) window.setTimeout(() => document.getElementById('f-name')?.focus({ preventScroll: true }), 1100);
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && open) { setOpen(false); openBtn.current?.focus(); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);

  const validate = (x = v) => {
    const e: Partial<typeof v> = {};
    if (x.name.trim().length < 2) e.name = 'Please enter your name.';
    if (!emailRe.test(x.email.trim())) e.email = 'Please enter a valid email address.';
    if (x.message.trim().length < 10) e.message = 'Write at least a short sentence (10+ characters).';
    return e;
  };
  const set = (k: keyof typeof v) => (ev: { target: { value: string } }) => {
    const nv = { ...v, [k]: ev.target.value };
    setV(nv);
    if (err[k]) setErr((p) => ({ ...p, [k]: validate(nv)[k] }));
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    const e = validate();
    setErr(e);
    const firstBad = (['name', 'email', 'message'] as const).find((k) => e[k]);
    if (firstBad) { document.getElementById(`f-${firstBad}`)?.focus(); return; }
    if (status === 'sending') return;                  // never send twice while a request is in flight
    setStatus('sending'); setErrMsg('');
    try {
      const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ name: v.name.trim(), email: v.email.trim(), message: v.message.trim(), website: hp }) });
      const data = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string; errors?: Partial<typeof v> };
      if (!r.ok || !data.ok) {
        if (data.errors) setErr(data.errors);
        setErrMsg(data.error || 'Something went wrong and the message was not sent.');
        setStatus('error'); return;
      }
      setStatus('sent'); setV({ name: '', email: '', message: '' }); setErr({});
    } catch {
      setErrMsg('I couldn’t reach the server, so the message was not sent. Please check your connection and try again.');
      setStatus('error');
    }
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(personal.email); setCopied('ok'); }
    catch {
      try { const t = document.createElement('textarea'); t.value = personal.email; document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); setCopied(ok ? 'ok' : 'fail'); }
      catch { setCopied('fail'); }
    }
    setTimeout(() => setCopied(null), 2200);
  };

  return (
    <main id="main" className="page contact">
      <PointerParallax>
        <Obj3D kind="plane" tone="butter" size={74} depth={30} float={6} rot={-14} className="hide-m" style={{ right: '6%', top: '15%' }} />
        <Obj3D kind="sphere" tone="coral" size={64} depth={24} float={8} className="hide-m" style={{ right: '27%', top: '9%' }} />
        <Obj3D kind="cube" tone="cobalt" size={46} depth={34} float={7} spin className="hide-m" style={{ right: '4%', top: '52%' }} />
        <Obj3D kind="spark" tone="lavender" size={50} depth={18} float={6} spin className="hide-m" style={{ right: '14%', top: '27%' }} />
      </PointerParallax>
      <div className="wrap">
        <header className="page-head">
          <p className="eyebrow">Contact</p>
          <SplitText as="h1" by="char" hover text="Write me a *letter*." />
          <p className="page-sub">Project, collaboration or just hello — open the envelope.</p>
        </header>

        <div className="contact-grid">
          <div className={`letter ${open ? 'open' : ''}`}>
            <div className="env">
              <div className="env-back" />
              <div className="env-flap" />
              <div className="env-seal" aria-hidden="true"><span>JG</span></div>
              <div className="env-addr" aria-hidden="true"><b>To: Jeet Gohel</b><span>Ahmedabad, Gujarat, India</span></div>
              <div className="env-stamp" aria-hidden="true"><i /></div>
              <div className="paper" {...(!open ? { inert: true } : {})}>
                <form id="contact-form" onSubmit={submit} noValidate aria-label="Contact form">
                  <p className="paper-date">Dear Jeet,</p>
                  <div className="hp-field" aria-hidden="true"><label>Leave this field empty<input tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} name="website" /></label></div>
                  <label className={err.name ? 'bad' : ''}>Your name
                    <input id="f-name" value={v.name} onChange={set('name')} autoComplete="name" aria-required="true" disabled={!open} aria-invalid={!!err.name} aria-describedby="e-name" maxLength={100} />
                    <small id="e-name" role="alert" aria-live="assertive">{err.name}</small></label>
                  <label className={err.email ? 'bad' : ''}>Your email
                    <input id="f-email" type="email" inputMode="email" value={v.email} onChange={set('email')} autoComplete="email" aria-required="true" disabled={!open} aria-invalid={!!err.email} aria-describedby="e-email" />
                    <small id="e-email" role="alert">{err.email}</small></label>
                  <label className={err.message ? 'bad' : ''}>Message
                    <textarea id="f-message" rows={5} aria-required="true" value={v.message} onChange={set('message')} disabled={!open} aria-invalid={!!err.message} aria-describedby="e-msg" maxLength={5000} />
                    <small id="e-msg" role="alert">{err.message}</small></label>
                  <div className="paper-foot">
                    <button className="btn-solid" type="submit" disabled={!open || status === 'sending'}>{status === 'sending' ? 'Sending…' : 'Send letter'}</button>
                    <span className="paper-sign">— {v.name.trim() || 'You'}</span>
                  </div>
                  <div className={`form-status ${status}`} role="status" aria-live="polite">
                    {status === 'sent' && <><Check /> Thanks — your message was sent. I'll reply by email.</>}
                    {status === 'sending' && <>Sending your message…</>}
                    {status === 'error' && <>{errMsg} You can also email <a href={`mailto:${personal.email}`}>{personal.email}</a> directly.</>}
                  </div>
                </form>
              </div>
              <div className="env-front" />
            </div>
            <Magnetic><button ref={openBtn} className="btn-solid env-open" onClick={() => toggleEnvelope(!open)} aria-expanded={open} aria-controls="contact-form">{open ? 'Close envelope' : 'Open the envelope'}</button></Magnetic>
          </div>

          <aside className="contact-side">
            <p className="eyebrow">Or directly</p>
            <p className="big-mail">{personal.email}</p>
            <Magnetic><button className="btn-line copy-ic" onClick={(e) => { copy(); const r = e.currentTarget.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + 4, 14); }}>{copied === 'ok' ? <><Check /> Copied</> : <><Copy /> Copy email</>}</button></Magnetic>
            <span className="sr-only" role="status">{copied === 'ok' ? 'Email copied' : copied === 'fail' ? 'Copy failed' : ''}</span>
            {copied === 'fail' && <p className="form-note">Couldn't copy automatically — please select the address above.</p>}
            <ul className="contact-links">
              <li><a href={personal.linkedin} target="_blank" rel="noreferrer">LinkedIn <Arrow /></a></li>
              <li><a href={personal.behance} target="_blank" rel="noreferrer">Behance <Arrow /></a></li>
              {personal.whatsapp && <li><a href={personal.whatsapp} target="_blank" rel="noreferrer"><MessageCircle /> WhatsApp <Arrow /></a></li>}
            </ul>
            <p className="form-note">{personal.location}</p>
          </aside>
        </div>
      </div>
    </main>
  );
}
