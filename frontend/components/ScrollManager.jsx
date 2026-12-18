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
    const smooth = action !== 'POP' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    let observer;
    let restoring = false;
    const cancel = () => {
      restoring = false;
      observer?.disconnect();
    };
    const remember = () => {
      if (!restoring) positions.current.set(key, window.scrollY);
    };
    // Wait for asynchronously loaded content when returning to a long page.
    // User gestures cancel restoration immediately. Never smooth GSAP's own scroll updates.
    const restore = () => {
      if (hash && saved == null) {
        const target = document.getElementById(hash.slice(1));
        if (!target) return;
        cancel();
        target.scrollIntoView({ behavior: smooth ? 'smooth' : 'instant' });
      } else {
        window.scrollTo({ top: saved || 0, behavior: 'instant' });
        if (!saved || (!document.querySelector('[data-loading]') && window.scrollY >= saved - 1))
          cancel();
      }
    };
    if (saved || hash) {
      restoring = true;
      observer = new ResizeObserver(restore);
      observer.observe(document.body);
    }
    restore();
    const timeout = restoring ? setTimeout(cancel, 12000) : undefined;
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
