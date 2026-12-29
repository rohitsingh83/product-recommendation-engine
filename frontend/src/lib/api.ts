import { useCallback, useEffect, useState } from "react";

export async function call<T>(path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch("/api/" + path, {
      signal,
      method: body === undefined ? "GET" : "POST",
      body: body === undefined ? undefined : JSON.stringify(body),
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    });
  } catch (e) {
    if (signal?.aborted) throw e;
    throw new Error(navigator.onLine ? "Cannot reach the shop's server. Check that it is running." : "You are offline. Connect to the internet and try again.");
  }
  if (response.status === 404) throw new Error("The shop has no record of this.");
  // The dev proxy answers 500 to 504 with no JSON when the server is not there.
  if (!response.ok) {
    const detail = await response.json().then((j) => j.detail, () => null);
    throw new Error(typeof detail === "string" ? detail : "The shop's server did not answer properly. Check that it is running.");
  }
  return response.json();
}

export const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

type State<T> = { key: string; data?: T; error?: string };

/** Loads a path and drops the request when the path or body changes. A null path loads nothing. */
export function useApi<T>(path: string | null, body?: unknown, { keep = false } = {}) {
  const [attempt, setAttempt] = useState(0);
  const sent = body === undefined ? "" : JSON.stringify(body);
  const key = path === null ? "" : `${path} ${sent}`;
  const [state, setState] = useState<State<T>>({ key: "" });
  useEffect(() => {
    if (path === null) return;
    const abort = new AbortController();
    call<T>(path, sent ? JSON.parse(sent) : undefined, abort.signal).then(
      (data) => setState({ key, data }),
      (e) => !abort.signal.aborted && setState((s) => ({ key, data: keep ? s.data : undefined, error: message(e) })),
    );
    return () => abort.abort();
  }, [path, sent, key, keep, attempt]);
  const retry = useCallback(() => {
    setState((s) => ({ ...s, key: "", error: undefined }));
    setAttempt((n) => n + 1);
  }, []);
  const current = state.key === key;
  return {
    data: path !== null && (current || keep) ? state.data : undefined,
    error: current ? state.error : undefined,
    loading: path !== null && !current,
    retry,
  };
}

export function useDebounced<T>(value: T, ms: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return settled;
}
