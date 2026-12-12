import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import { Arrow } from './fx/Arrow';
import { Magnetic } from './fx/Magnetic';
import { burst } from './fx/burst';
import { personal } from '../data/personal';

/** Giant footer name: letters rise in one by one, a light sweep runs through, and each letter springs up on hover. */
function FooterWord({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (typeof IntersectionObserver === 'undefined') { setOn(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 0.25 });
    io.observe(el); return () => io.disconnect();
  }, []);
  return (
    <p ref={ref} className={`footer-word fw${on ? ' in' : ''}`} aria-hidden="true">
      {Array.from(text).map((c, i) => <span key={i} className="fw-c" style={{ '--i': i } as React.CSSProperties}>{c === ' ' ? '\u00a0' : c}</span>)}
    </p>
  );
}

export function Footer() {
  return (
    <footer className="footer stack-top">
      <div className="wrap footer-in">
        <div>
          <p className="eyebrow">Let's make something</p>
          <a className="footer-mail" href={`mailto:${personal.email}`}>{personal.email}</a>
        </div>
        <ul className="footer-links">
          <li><a href={personal.linkedin} target="_blank" rel="noreferrer">LinkedIn <Arrow /></a></li>
          <li><a href={personal.behance} target="_blank" rel="noreferrer">Behance <Arrow /></a></li>
          <li><Link to="/resume">Resume</Link></li>
          <li><Link to="/contact">Contact</Link></li>
          <li className="to-top"><Magnetic><button type="button" className="btn-line" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); burst(r.left + r.width / 2, r.top, 16); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Back to top <ArrowUp /></button></Magnetic></li>
        </ul>
        <FooterWord text={personal.name} />
        <p className="footer-fine">© {new Date().getFullYear()} {personal.name} · {personal.location}</p>
      </div>
    </footer>
  );
}
