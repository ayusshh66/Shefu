import { useRef, useState } from 'react';
import { ArrowUpRight, Eye, EyeOff, KeyRound, LockKeyhole, Settings2, Check } from 'lucide-react';
import { Modal } from './Kitchen';
import ArrowFillButton from './ArrowFillButton';
import useGeminiSettings from './useGeminiSettings';
import './ai.css';

const sourceName = (source) => (source === 'personal' ? 'Personal Gemini API' : 'Shefuシ default');

function ConfigurationStatus({ ai }) {
  if (ai.failed)
    return (
      <p role="alert">
        Couldn’t load your API source.{' '}
        <button className="text-link" onClick={ai.load}>
          Retry
        </button>
      </p>
    );
  return (
    <p role="status" className="row muted">
      <KeyRound size={18} />
      Checking your API source…
    </p>
  );
}

function KeyDialog({ ai, onContinue }) {
  const input = useRef(null);
  const [show, setShow] = useState(false);
  const { config, dialog, pending, error } = ai;
  const first = dialog === 'first';
  const [action, setAction] = useState('');
  async function submit(choice, event) {
    event?.preventDefault();
    if (pending) return;
    setAction(choice);
    const value = choice === 'connect' ? input.current.value.trim() : undefined;
    if (input.current) input.current.value = '';
    setShow(false);
    const saved = await ai.change(choice, value);
    if (first && saved) onContinue(saved);
  }
  if (dialog === 'remove')
    return (
      <Modal title="Remove personal key?" onClose={ai.close}>
        <p>
          This removes {config.maskedId} from Shefuシ and switches recipes to the default API. Your
          Google key will remain active in AI Studio.
        </p>
        {error && (
          <p role="alert" className="danger">
            {error}
          </p>
        )}
        <div className="split">
          <button className="btn light" disabled={pending} onClick={ai.close}>
            Cancel
          </button>
          <button className="btn rust" disabled={pending} onClick={() => submit('remove')}>
            {pending ? 'Removing…' : 'Confirm removal'}
          </button>
        </div>
      </Modal>
    );
  return (
    <Modal title="Power your own kitchen." onClose={ai.close}>
      <div className="key-content stack">
        <p>
          Connect a Gemini API key to use your own Google AI quota. Google’s usage limits and your
          project’s billing settings apply.
        </p>
        {config.connected && (
          <p className="muted">
            Connected · {config.maskedId}. Your current key stays connected until a replacement is
            verified.
          </p>
        )}
        {config.canConnect ? (
          <form className="stack" onSubmit={(event) => submit('connect', event)} autoComplete="off">
            <label className="field" htmlFor="gemini-input">
              Personal Gemini API key
            </label>
            <div className="key-input">
              <input
                id="gemini-input"
                ref={input}
                type={show ? 'text' : 'password'}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="Paste your key"
                minLength={16}
                maxLength={512}
                pattern="[!-~]{16,512}"
                title="Enter a Gemini key without spaces."
                required
                disabled={pending}
              />
              <button
                type="button"
                aria-label={show ? 'Hide API key' : 'Show API key'}
                className="icon"
                disabled={pending}
                onClick={() => setShow(!show)}
              >
                {show ? <EyeOff /> : <Eye />}
              </button>
            </div>
            <div className="split">
              <small className="row">
                <LockKeyhole size={15} />
                Encrypted on the server
              </small>
              <a
                className="text-link"
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
              >
                Get a Gemini key <ArrowUpRight />
              </a>
            </div>
            <ArrowFillButton disabled={pending}>
              {pending && action === 'connect' ? 'Verifying key…' : 'Verify and connect'}
            </ArrowFillButton>
          </form>
        ) : (
          <p className="tips">
            Personal key storage is unavailable. You can still use the Shefuシ default.
          </p>
        )}
        {pending && (
          <span role="status" className="sr-only">
            Updating API source…
          </span>
        )}
        {error && (
          <p role="alert" className="danger">
            {error}
          </p>
        )}
        {config.connected && config.source !== 'personal' && config.canConnect && (
          <button className="btn light" disabled={pending} onClick={() => submit('personal')}>
            Use saved personal key
          </button>
        )}
        {(first || dialog === 'manage' || config.source === 'personal') && (
          <button className="text-link key-default" disabled={pending} onClick={() => submit('default')}>
            {pending && action === 'default' ? 'Switching…' : 'Continue with Shefuシ’s default API'}
          </button>
        )}
      </div>
    </Modal>
  );
}

export function GeneratorSource({ ai, busy, onContinue }) {
  const { config, pending, dialog } = ai;
  return (
    <div className="api-strip">
      {!config || ai.failed ? (
        <ConfigurationStatus ai={ai} />
      ) : (
        <>
          <div className="split">
            <span className="row" aria-live="polite">
              <KeyRound size={17} />
              {sourceName(config.source)}
              {config.source === 'personal' && <small>{config.maskedId}</small>}
            </span>
            <button className="text-link" disabled={busy || pending} onClick={() => ai.open('manage')}>
              <Settings2 />
              {config.connected ? 'Manage API' : 'Connect a key'}
            </button>
          </div>
          {ai.error && !dialog && (
            <p role="alert" className="danger">
              {ai.error}
            </p>
          )}
          {dialog && <KeyDialog ai={ai} onContinue={onContinue} />}
        </>
      )}
    </div>
  );
}

export default function AIConfiguration() {
  const ai = useGeminiSettings();
  const { config, pending, dialog } = ai;
  const personal = config?.source === 'personal';
  return (
    <section className="ai-config panel stack" aria-labelledby="ai-heading">
      <div className="split">
        <h2 id="ai-heading">AI Configuration</h2>
        {config && (
          <span className="tag" role="status">
            <KeyRound size={16} />
            {sourceName(config.source)}
          </span>
        )}
      </div>
      {!config || ai.failed ? (
        <ConfigurationStatus ai={ai} />
      ) : (
        <>
          <p>
            {config.connected ? (
              <span className="row">
                <Check size={17} />
                Personal key connected · {config.maskedId}
              </span>
            ) : (
              'No personal key connected. Recipes use the shared Shefuシ quota.'
            )}
          </p>
          {!config.canConnect && <p className="muted">Personal key storage is currently unavailable.</p>}
          <div className="row wrap">
            <ArrowFillButton disabled={pending || !config.canConnect} onClick={() => ai.open('connect')}>
              {config.connected ? 'Replace API key' : 'Connect API key'}
            </ArrowFillButton>
            {config.connected && (
              <>
                <button
                  className="btn light"
                  disabled={pending || (!personal && !config.canConnect)}
                  onClick={() => ai.change(personal ? 'default' : 'personal')}
                >
                  {personal ? 'Use Shefuシ default' : 'Use personal API'}
                </button>
                <button
                  className="text-link danger"
                  disabled={pending}
                  onClick={() => ai.open('remove')}
                >
                  Remove API key
                </button>
              </>
            )}
          </div>
          {ai.error && !dialog && (
            <p role="alert" className="danger">
              {ai.error}
            </p>
          )}
          {dialog && <KeyDialog ai={ai} />}
        </>
      )}
    </section>
  );
}
