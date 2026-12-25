import { useEffect, useEffectEvent, useState } from "react";

/**
 * A search box that searches by itself once typing pauses, with the search in the URL (`value`).
 * The box stays the same one while results load, so it keeps its focus and what is typed meanwhile;
 * it follows the URL only when something else changed it (back, "clear").
 * `submit` searches at once (Enter).
 */
export function useSearchBox({ value, onSearch, delay = 300 }: { value: string; onSearch: (q: string) => void; delay?: number }) {
  const [text, setText] = useState(value);
  const [seen, setSeen] = useState(value);
  // Searches sent whose results have not arrived yet, oldest first.
  const [sent, setSent] = useState<string[]>([]);

  if (value !== seen) {
    setSeen(value);
    const index = sent.indexOf(value);
    setSent(index === -1 ? [] : sent.slice(index + 1));
    if (index === -1) setText(value);
  }

  function search(q: string) {
    if (q === (sent.at(-1) ?? value)) return;
    setSent([...sent, q]);
    onSearch(q);
  }

  const onPause = useEffectEvent(() => search(text.trim()));
  useEffect(() => {
    const timer = setTimeout(onPause, delay);
    return () => clearTimeout(timer);
  }, [text, delay]);

  return { text, setText, submit: () => search(text.trim()) };
}
