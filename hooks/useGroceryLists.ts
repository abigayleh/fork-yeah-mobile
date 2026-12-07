import { Alert } from 'react-native';
import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import {
  createGroceryList, deleteGroceryList, fetchGroceryLists,
  renameGroceryList, saveGroceryItems, type GroceryList,
} from '../lib/groceryApi';
import type { GroceryItem } from './useGroceryItemsEditor';

export const groceryListsQuery = (uid: string) =>
  queryOptions({ queryKey: ['groceryLists', uid], queryFn: fetchGroceryLists, staleTime: 60_000 });

const NONE: GroceryList[] = [];
const fail = (message: string) => () => Alert.alert('Error', message);

// Persisted to disk (lib/queryPersistence), so the lists paint on launch and refresh behind.
// Writes are pessimistic: the cache only changes once the server confirms.
export function useGroceryLists() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { queryKey, ...options } = groceryListsQuery(user?.uid ?? '');
  const { data, isPending, isError } = useQuery({ queryKey, ...options, enabled: Boolean(user) });

  const update = (fn: (lists: GroceryList[]) => GroceryList[]) =>
    queryClient.setQueryData(queryKey, (lists = []) => fn(lists));
  const patch = (id: string, change: Partial<GroceryList>) =>
    update((lists) => lists.map((l) => (l.id === id ? { ...l, ...change } : l)));

  const create = useMutation({
    mutationFn: ({ name, itemNames }: { name: string; itemNames?: string[] }) => createGroceryList(name, itemNames),
    onSuccess: (created) => update((lists) => [...lists, created]),
    onError: fail('Could not create the list.'),
  });

  const rename = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => renameGroceryList(id, name),
    onSuccess: (_, { id, name }) => patch(id, { name }),
    onError: fail('Could not rename the list.'),
  });

  const remove = useMutation({
    mutationFn: deleteGroceryList,
    onSuccess: (_, id) => update((lists) => lists.filter((l) => l.id !== id)),
    onError: fail('Could not delete the list.'),
  });

  const saveItems = useMutation({
    mutationFn: ({ id, items }: { id: string; items: GroceryItem[] }) => saveGroceryItems(id, items),
    onSuccess: (items, { id }) => patch(id, { items }),
    onError: fail('Could not save the list.'),
  });

  return {
    lists: data ?? NONE,
    // Only true with nothing on disk yet; a cached copy shows while the refresh runs.
    loading: isPending && Boolean(user),
    loadFailed: isError && !data,
    create, rename, remove, saveItems,
  };
}
