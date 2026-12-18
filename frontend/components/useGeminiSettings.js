import { useEffect, useRef, useState, useCallback } from 'react';
import api from '../services/api';

const endpoint = '/gemini';
function secureDestination() {
  const url = new URL(api.getUri({ url: endpoint + '/key' }), window.location.href);
  const local = (host) => ['localhost', '127.0.0.1', '[::1]'].includes(host);
  return (
    (url.protocol === 'https:' && window.isSecureContext) ||
    (local(url.hostname) && local(location.hostname))
  );
}

export default function useGeminiSettings() {
  const [config, setConfig] = useState(null);
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [dialog, setDialog] = useState(null);
  const version = useRef(0);
  const lock = useRef(false);
  const channel = useRef(null);
  const load = useCallback(async () => {
    if (lock.current) return;
    const id = ++version.current;
    setFailed(false);
    try {
      const { data } = await api.get(endpoint, { timeout: 15000 });
      if (id === version.current) setConfig(data.data);
    } catch {
      if (id === version.current) setFailed(true);
    }
  }, []);
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) load();
    });
    const updates = 'BroadcastChannel' in window ? new BroadcastChannel('shefu-ai-changed') : null;
    channel.current = updates;
    if (updates) updates.onmessage = load;
    else window.addEventListener('focus', load);
    return () => {
      active = false;
      updates?.close();
      channel.current = null;
      window.removeEventListener('focus', load);
    };
  }, [load]);
  function open(mode) {
    setError('');
    setDialog(mode);
  }
  async function change(action, key) {
    if (lock.current) return;
    if (action === 'connect' && !secureDestination()) {
      setError('Use a secure HTTPS connection to send a personal API key.');
      return;
    }
    lock.current = true;
    ++version.current;
    setPending(true);
    setError('');
    try {
      const options = { timeout: 18000 };
      let result;
      if (action === 'connect')
        result = await api.put(
          endpoint + '/key',
          { key },
          { ...options, adapter: 'fetch', fetchOptions: { redirect: 'error' } },
        );
      else if (action === 'remove') result = await api.delete(endpoint + '/key', options);
      else if (action === 'dismiss') result = await api.post(endpoint + '/dismiss', {}, options);
      else result = await api.patch(endpoint + '/source', { source: action }, options);
      const saved = result.data.data;
      setConfig(saved);
      setFailed(false);
      setDialog(null);
      channel.current?.postMessage('refresh');
      return saved;
    } catch (e) {
      const message = e.response?.data?.message;
      setError(
        typeof message === 'string'
          ? message
          : 'Couldn’t update your API configuration. Please try again.',
      );
    } finally {
      setPending(false);
      lock.current = false;
    }
  }
  function close(event) {
    if (lock.current) {
      event?.preventDefault();
      return;
    }
    if (dialog === 'first') {
      setConfig((prev) => ({ ...prev, promptSeen: true }));
      change('dismiss');
    }
    setDialog(null);
    setError('');
  }
  return { config, failed, pending, error, dialog, load, open, close, change };
}
