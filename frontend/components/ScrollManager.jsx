import { useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

// Leave window scrolling to the browser and ScrollTrigger. Restore only on navigation.
export default function ScrollManager() {
  const { key, hash } = useLocation();
  const action = useNavigationType();
  const positions = useRef(new Map());
  useLayoutEffect(() => {
    const prev = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    return () => {
      history.scrollRestoration = prev;
    };
  }, []);
  useLayoutEffect(() => {
    const saved = action === 'POP' ? positions.current.get(key) : undefined;
    const remember = () => positions.current.set(key, window.scrollY);
    const target = hash && document.getElementById(hash.slice(1));
    const smooth = action !== 'POP' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    let observer;
    if (target && saved == null) {
      target.scrollIntoView({ behavior: smooth ? 'smooth' : 'instant' });
    } else {
      // Lazy routes may still be waiting for their API response.
      const restore = () => {
        window.scrollTo({ top: saved || 0, behavior: 'instant' });
        if (window.scrollY >= (saved || 0) - 1) observer?.disconnect();
      };
      if (saved) {
        observer = new ResizeObserver(restore);
        observer.observe(document.body);
      }
      restore();
    }
    const cancel = () => observer?.disconnect();
    const timeout = setTimeout(cancel, 5000);
    window.addEventListener('scroll', remember, { passive: true });
    for (const event of ['wheel', 'touchstart', 'keydown', 'pointerdown'])
      window.addEventListener(event, cancel, { passive: true });
    return () => {
      cancel();
      clearTimeout(timeout);
      window.removeEventListener('scroll', remember);
      for (const event of ['wheel', 'touchstart', 'keydown', 'pointerdown'])
        window.removeEventListener(event, cancel);
    };
  }, [key, hash, action]);
  return null;
}
