import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import DraggableFlatList from 'react-native-draggable-flatlist';
import { type GroceryList } from '../../../../lib/groceryApi';
import GroceryListCard from '../../../../components/GroceryListCard';
import NamePromptModal from '../../../../components/NamePromptModal';
import { useGroceryLists } from '../../../../hooks/useGroceryLists';
import { useDragActivation } from '../../../../hooks/useDragActivation';
import { writeGrocerySnapshot } from '../../../../lib/widgetSnapshot';

export default function GroceryListsScreen() {
  const { lists, loading, loadFailed, create, rename, remove, saveItems, reorder } = useGroceryLists();
  const { activationDistance, onDragBegin, endDrag } = useDragActivation();
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [createOpen, setCreateOpen] = useState(false);
  const [renamingList, setRenamingList] = useState<GroceryList | null>(null);
  const [pendingAddId, setPendingAddId] = useState<string | null>(null);
  const { list: listParam, add } = useLocalSearchParams<{ list?: string; add?: string }>();

  useEffect(() => { if (loadFailed) Alert.alert('Error', 'Could not load your grocery lists.'); }, [loadFailed]);

  useEffect(() => { if (!loading) writeGrocerySnapshot(lists); }, [lists, loading]);

  // Arriving from a widget: open the list it was showing, and its quick-add sheet.
  useEffect(() => {
    if (loading || !listParam || !lists.some((l) => l.id === listParam)) return;
    setExpandedIds((prev) => new Set(prev).add(listParam));
    if (add === '1') setPendingAddId(listParam);
    router.setParams({ list: undefined, add: undefined });
  }, [loading, listParam, add, lists]);

  const toggleExpanded = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCreate = (name: string) => {
    setCreateOpen(false);
    create.mutate({ name }, {
      onSuccess: (created) => setExpandedIds((prev) => new Set(prev).add(created.id)),
    });
  };

  const handleRename = (name: string) => {
    if (renamingList) rename.mutate({ id: renamingList.id, name });
    setRenamingList(null);
  };

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.heading}>Grocery Lists</Text>
        <TouchableOpacity testID="grocery-new-list" style={styles.createBtn} onPress={() => setCreateOpen(true)}>
          <Text style={styles.createBtnText}>+ New List</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator style={styles.loader} size="large" color="#0f766e" />
      ) : (
        <DraggableFlatList
          data={lists}
          keyExtractor={(list) => list.id}
          containerStyle={styles.fill}
          contentContainerStyle={styles.list}
          automaticallyAdjustKeyboardInsets
          activationDistance={activationDistance}
          onDragBegin={onDragBegin}
          onDragEnd={({ data, from, to }) => {
            endDrag();
            if (from !== to) reorder.mutate(data.map((list) => list.id));
          }}
          ListEmptyComponent={<Text style={styles.emptyText}>No grocery lists yet. Create one!</Text>}
          renderItem={({ item, drag, isActive }) => (
            <GroceryListCard
              list={item}
              expanded={expandedIds.has(item.id)}
              onToggleExpand={() => toggleExpanded(item.id)}
              onRenameList={() => setRenamingList(item)}
              onDeleteList={() => remove.mutate(item.id)}
              onSaveItems={(items) => saveItems.mutateAsync({ id: item.id, items })}
              onDrag={drag}
              isDragging={isActive}
              requestQuickAdd={pendingAddId === item.id}
              onQuickAddOpened={() => setPendingAddId(null)}
            />
          )}
        />
      )}

      <NamePromptModal
        visible={createOpen}
        title="New Grocery List"
        placeholder="e.g. Weekly Groceries"
        confirmLabel="Create"
        onCancel={() => setCreateOpen(false)}
        onConfirm={handleCreate}
      />

      <NamePromptModal
        visible={!!renamingList}
        title="Rename Grocery List"
        initialValue={renamingList?.name}
        confirmLabel="Rename"
        onCancel={() => setRenamingList(null)}
        onConfirm={handleRename}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#fffaf0' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, paddingTop: 56 },
  heading: { fontSize: 26, fontWeight: '800', color: '#115e59' },
  createBtn: { backgroundColor: '#0f766e', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
  createBtnText: { color: '#fff', fontWeight: '700' },
  loader: { marginTop: 40 },
  fill: { flex: 1 },
  list: { paddingHorizontal: 16, paddingBottom: 20 },
  emptyText: { textAlign: 'center', color: '#5e6a63', marginTop: 40 },
});
