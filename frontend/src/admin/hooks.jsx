import { useCallback, useEffect, useState } from "react";
import { useAuth } from "./auth";

export function useLoad(path) {
  const { call } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const reload = useCallback(() => {
    call(path)
      .then((d) => {
        setData(d);
        setError("");
      })
      .catch((e) => setError(e.message));
  }, [call, path]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, error, reload };
}

// Wraps a save action with busy/status state. run() resolves true on success.
export function useSave(fn) {
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);

  const run = async (...args) => {
    setBusy(true);
    setStatus(null);
    try {
      await fn(...args);
      setStatus({ type: "ok", text: "Saved ✓" });
      return true;
    } catch (e) {
      setStatus({ type: "error", text: e.message });
      return false;
    } finally {
      setBusy(false);
    }
  };

  return { run, status, busy };
}

export function Status({ status }) {
  return status ? <span className={`form-msg ${status.type}`}>{status.text}</span> : null;
}

export function Field({ label, children }) {
  return (
    <label>
      {label}
      {children}
    </label>
  );
}
