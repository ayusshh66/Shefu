// Adapted from Hyperiux Vault's Arrow Fill Button. See THIRD_PARTY.md.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import './arrow.css';

export default function ArrowFillButton({ to, href, className = '', children, ...props }) {
  const Element = to ? Link : href ? 'a' : 'button';
  const [pressed, setPressed] = useState(false);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  function press(event) {
    if (event.pointerType === 'mouse' || !matchMedia('(max-width:1279px)').matches) return;
    clearTimeout(timer.current);
    setPressed(true);
  }
  function release() {
    if (!pressed) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setPressed(false), 450);
  }
  return (
    <Element
      to={to}
      href={href}
      {...props}
      onPointerDown={press}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={release}
      data-pressed={pressed}
      className={'btn arrow-fill ' + className}
    >
      <span className="fill-label">{children}</span>
      <span aria-hidden className="fill-disc" />
      <span aria-hidden className="fill-copy">
        {children}
      </span>
      <span aria-hidden className="fill-arrow">
        <ArrowRight strokeWidth={1.8} />
        <ArrowRight strokeWidth={1.8} />
      </span>
    </Element>
  );
}
