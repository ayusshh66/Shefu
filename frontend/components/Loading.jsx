import { useLocation } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import './loading.css';

const repeat = (count, render) => Array.from({ length: count }, (_, index) => render(index));
function Block({ width, height = 14, round = false }) {
  return <i className="sk-block" style={{ width, height, borderRadius: round ? '50%' : undefined }} />;
}
function Lines({ count = 3 }) {
  return (
    <div className="sk-lines">
      {repeat(count, (i) => (
        <Block key={i} width={i === count - 1 ? '57%' : i % 2 ? '88%' : '100%'} />
      ))}
    </div>
  );
}
function Rows({ count = 3, size = 46 }) {
  return repeat(count, (i) => (
    <div className="row sk-row" key={i}>
      <Block round width={size} height={size} />
      <Lines count={2} />
    </div>
  ));
}
function Panel({ children, variant = '' }) {
  return (
    <div className={'panel stack sk-panel ' + variant}>
      {children ?? (
        <>
          <Block width="43%" height={23} />
          <Rows />
        </>
      )}
    </div>
  );
}
function Cover() {
  return (
    <Panel variant="sk-cover">
      <div className="stack">
        <Block width="47%" />
        <Block width="86%" height={44} />
        <Lines count={2} />
        <Block width="56%" height={42} />
      </div>
      <i className="sk-block sk-dish" />
    </Panel>
  );
}
function Layout({ type }) {
  switch (type) {
    case 'dashboard':
      return (
        <div className="bento">
          <Cover />
          <div className="sk-metrics">
            {repeat(3, (i) => (
              <div className="row" key={i}>
                <Block width={26} height={26} round />
                <Block width="42%" />
                <Block width="13%" height={31} />
              </div>
            ))}
          </div>
          <Panel />
          <Panel />
        </div>
      );
    case 'pantry':
      return (
        <div className="stack">
          {repeat(2, (i) => (
            <div className="stack" key={i}>
              <Block width="25%" height={23} />
              <div className="sk-stock-grid">
                {repeat(4, (j) => (
                  <Panel key={j}>
                    <div className="row">
                      <Lines />
                      <Block round width={36} height={36} />
                      <Block round width={36} height={36} />
                    </div>
                  </Panel>
                ))}
              </div>
            </div>
          ))}
        </div>
      );
    case 'recipes':
      return (
        <div className="stack">
          <Block width="28%" height={26} />
          <Panel variant="sk-orbit">
            <i className="sk-block sk-dish" />
            <div className="stack">
              <Block width="40%" />
              <Block width="95%" height={46} />
              <Block width="75%" height={46} />
              <Block width="56%" height={40} />
            </div>
            <Lines count={6} />
          </Panel>
        </div>
      );
    case 'detail':
      return (
        <div className="stack">
          <Cover />
          <div className="recipeBody">
            <Panel />
            <div className="stack">
              <Block width="45%" height={24} />
              <Rows count={5} size={38} />
            </div>
          </div>
        </div>
      );
    case 'meal-plan':
      return (
        <div className="sk-week">
          {repeat(7, (i) => (
            <div key={i}>
              <Block height={56} />
              {repeat(3, (j) => (
                <Block height={185} key={j} />
              ))}
            </div>
          ))}
        </div>
      );
    case 'shopping-list':
      return (
        <div className="sk-shop">
          <Panel variant="sk-summary">
            <Block width="50%" height={25} />
            <Block />
            <Block height={46} />
          </Panel>
          <div className="stack">
            <Panel />
            <Panel />
          </div>
        </div>
      );
    case 'settings':
      return (
        <div className="sk-account">
          <Panel variant="sk-summary">
            <Block width="43%" height={24} />
            <Block height={50} />
            <Block height={50} />
            <Block height={46} />
          </Panel>
          <Panel>
            <Block width="55%" height={26} />
            <Rows size={32} count={6} />
          </Panel>
        </div>
      );
    case 'generate':
      return (
        <div className="generator">
          {repeat(2, (i) => (
            <Panel key={i}>
              <Block width="52%" height={24} />
              <Block height={47} />
              <Lines />
              <Block height={i ? 80 : 230} />
              {i === 1 && <Block height={46} />}
            </Panel>
          ))}
        </div>
      );
    case 'picker':
      return <Rows />;
    default:
      return <Cover />;
  }
}

export function Skeleton({ type }) {
  return (
    <div className={'page-loading sk-' + type} role="status" data-loading={type}>
      <span className="sr-only">Loading {type.replace('-', ' ')}…</span>
      <div aria-hidden="true">
        <Layout type={type} />
      </div>
    </div>
  );
}

export function LoadError({ label, retry }) {
  return (
    <div className="load-error row wrap" role="alert">
      Couldn’t load {label}.
      <button className="text-link" onClick={retry} type="button">
        <RotateCcw />
        Retry
      </button>
    </div>
  );
}

export default function RouteLoading() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const first = (user?.user?.name || user?.name)?.split(' ')[0];
  const type = pathname.startsWith('/recipes/') ? 'detail' : pathname.slice(1) || 'home';
  const labels = {
    dashboard: ['Kitchen dashboard', 'Welcome back' + (first ? ', ' + first : '') + '.'],
    pantry: ['Ingredient inventory', 'My pantry'],
    recipes: ['Recipe library', 'My recipes'],
    generate: ['AI recipe generator', 'What’s in your kitchen?'],
    detail: ['My recipes', 'Recipe details'],
    'meal-plan': ['Weekly calendar', 'Meal planner'],
    'shopping-list': ['Grocery run', 'Shopping list'],
    settings: ['Your account', 'Settings'],
    login: ['Shefuシ', 'Sign in'],
    signup: ['Shefuシ', 'Create your account'],
  };
  const header = labels[type];
  return (
    <main id="main" className={'page' + (type === 'meal-plan' ? ' spacious' : '')}>
      {header && (
        <header className="pageTitle">
          <p className="eyebrow">{header[0]}</p>
          <h1>{header[1]}</h1>
        </header>
      )}
      <Skeleton type={type} />
    </main>
  );
}
