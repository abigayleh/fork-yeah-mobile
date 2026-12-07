import { useEffect, useRef } from 'react';
import { hydrateGroceryItems, type GroceryItem, type GroceryItemsEditorState } from './useGroceryItemsEditor';

const SAVE_DELAY = 600;

// Compares only what the editor round-trips, so server-side extras never force a reset.
const fingerprint = (items: GroceryItem[]) =>
  JSON.stringify(items.map((i) => [String(i.name ?? '').trim(), Boolean(i.checked)]));

// Autosaves the editor on a short debounce, and adopts newer server copies (e.g. a
// cached list replaced by the fresh fetch) — unless a local edit is still unsaved.
export function useGroceryAutosave(
  editor: GroceryItemsEditorState,
  serverItems: GroceryItem[],
  save: (items: GroceryItem[]) => Promise<unknown>,
) {
  const synced = useRef(fingerprint(serverItems));
  const pending = useRef(0);

  useEffect(() => {
    const items = editor.toGroceryItems();
    if (fingerprint(items) === synced.current) return;
    pending.current += 1;
    let fired = false;
    const timeout = setTimeout(() => {
      fired = true;
      save(items).catch(() => {}).finally(() => { pending.current -= 1; });
    }, SAVE_DELAY);
    return () => {
      clearTimeout(timeout);
      if (!fired) pending.current -= 1;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor.items]);

  useEffect(() => {
    synced.current = fingerprint(serverItems);
    if (pending.current === 0 && synced.current !== fingerprint(editor.toGroceryItems())) {
      editor.resetLines(hydrateGroceryItems(serverItems));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverItems]);
}
