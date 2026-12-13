import { useCallback, useEffect, useRef, useState } from "react";

// Loads data when the page opens (and again whenever `deps` change).
//   loading  - true only until the FIRST result arrives (show a spinner)
//   fetching - true during any request (can dim the old data while new data loads)
//   error    - message if the request failed
//   reload   - call it after saving something to refresh the data
export function useFetch<T>(fetcher: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  // Always call the newest version of fetcher without making it a dependency.
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    let cancelled = false; // ignore answers from outdated requests
    setFetching(true);

    fetcherRef
      .current()
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setError("");
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
        setFetching(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, ...deps]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  return { data, loading, fetching, error, reload };
}
