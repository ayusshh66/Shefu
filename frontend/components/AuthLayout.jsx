import '../pages/account.css';
export default function AuthLayout({ signup, title, children }) {
  return (
    <main id="main" className="auth page">
      <section className={'art' + (signup ? ' golden' : '')} aria-hidden="true">
        <img src={signup ? '/kitchen/paneer.webp' : '/kitchen/teriyaki.webp'} alt="" />
        <img src={signup ? '/kitchen/chickpea.webp' : '/kitchen/spaghetti.webp'} alt="" />
      </section>
      <section className="stack">
        <p className="eyebrow">Shefuシ · The living kitchen</p>
        <h1>{title}</h1>
        {children}
      </section>
    </main>
  );
}
