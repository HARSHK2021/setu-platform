import { useState, useEffect, useCallback } from 'react';
import api, { errMsg } from './api';
import { useToast } from './components/ui.jsx';

// GET helper: { data, loading, error, reload }
export function useApi(url) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get(url);
      setData(r.data);
      setError('');
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  }, [url]);
  useEffect(() => {
    load();
  }, [load]);
  return { data, loading, error, reload: load };
}

// Action helper: run(asyncFn, successMessage) -> result or null (errors are toasted)
export function useAct() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const run = async (fn, ok) => {
    setBusy(true);
    try {
      const r = await fn();
      if (ok) toast(ok);
      return r || true;
    } catch (e) {
      toast(errMsg(e), 'error');
      return null;
    } finally {
      setBusy(false);
    }
  };
  return { run, busy };
}

export function useForm(initial) {
  const [v, setV] = useState(initial);
  const on = (e) => setV((s) => ({ ...s, [e.target.name]: e.target.value }));
  return [v, on, setV];
}
