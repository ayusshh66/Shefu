import { useEffect, useRef } from 'react';
import { Search, X, ChefHat } from 'lucide-react';
import { motion } from 'framer-motion';

export function Page({ title, kicker, action, children, wide = false }) {
  return (
    <main id="main" className={'page' + (wide ? ' spacious' : '')}>
      <header className="split pageTitle">
        <div>
          <p className="eyebrow">{kicker}</p>
          <h1>{title}</h1>
        </div>
        {action}
      </header>
      {children}
    </main>
  );
}
export function Loading() {
  return (
    <div className="skeleton" role="status">
      <span className="sr-only">Loading Shefuシ</span>
    </div>
  );
}
export function Empty({ children, icon: Icon = ChefHat }) {
  return (
    <div className="empty stack">
      <Icon size={36} />
      {children}
    </div>
  );
}
export function SearchBox({ value, onChange, placeholder }) {
  return (
    <label className="search">
      <Search size={18} />
      <input
        aria-label={placeholder}
        type="search"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
export function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const modal = ref.current;
    modal.showModal();
    return () => modal.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="panel stack sheet"
      aria-label={title}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) {
          const r = ref.current.getBoundingClientRect();
          if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
            onClose();
        }
      }}
    >
      <div className="split">
        <h2>{title}</h2>
        <button className="icon" aria-label="Close" onClick={onClose}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Choices({ options, selected, onChange }) {
  return (
    <div className="row wrap">
      {options.map((opt) => (
        <motion.button
          key={opt}
          type="button"
          whileTap={{ scale: 0.97 }}
          className="chip"
          aria-pressed={Array.isArray(selected) ? selected.includes(opt) : opt === selected}
          onClick={() => onChange(opt)}
        >
          {opt}
        </motion.button>
      ))}
    </div>
  );
}
