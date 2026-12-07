import { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Modal, ActivityIndicator, ScrollView, TextInput, Alert,
} from 'react-native';
import { type GroceryList as GList } from '../lib/groceryApi';
import { useGroceryLists } from '../hooks/useGroceryLists';

type Props = { visible: boolean; onClose: () => void; lines: string[] };

// Turns a recipe's ingredient lines into grocery items and adds them to a chosen
// list (deduping by name), or into a brand-new list.
export default function AddToGroceryListModal({ visible, onClose, lines }: Props) {
  const { lists, loading, create, saveItems } = useGroceryLists();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');

  const cleanLines = Array.from(new Set(lines.map((l) => l.trim()).filter(Boolean)));

  const reset = () => {
    setCreating(false);
    setNewName('');
  };

  const finish = (count: number) => {
    onClose();
    Alert.alert('Added to grocery list', `${count} item${count === 1 ? '' : 's'} added.`);
  };

  const addToList = (list: GList) => {
    const existing = new Set(list.items.map((i) => String(i.name || '').trim().toLowerCase()));
    const additions = cleanLines
      .filter((l) => !existing.has(l.toLowerCase()))
      .map((name) => ({ name, checked: false }));
    setBusyId(list.id);
    saveItems.mutate({ id: list.id, items: [...list.items, ...additions] }, {
      onSuccess: () => finish(additions.length),
      onSettled: () => setBusyId(null),
    });
  };

  const createWithItems = () => {
    const name = newName.trim();
    if (!name) return;
    setBusyId('__new__');
    // The create route takes names, not item objects.
    create.mutate({ name, itemNames: cleanLines }, {
      onSuccess: () => finish(cleanLines.length),
      onSettled: () => setBusyId(null),
    });
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} onShow={reset}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>Add to grocery list</Text>
          <Text style={styles.subtitle}>{cleanLines.length} ingredient{cleanLines.length === 1 ? '' : 's'}</Text>

          {loading ? (
            <ActivityIndicator color="#0f766e" style={{ marginVertical: 24 }} />
          ) : creating ? (
            <View style={styles.createBox}>
              <TextInput
                style={styles.input}
                value={newName}
                onChangeText={setNewName}
                placeholder="List name"
                placeholderTextColor="#9ca3af"
                autoFocus
              />
              <View style={styles.createActions}>
                <TouchableOpacity onPress={() => setCreating(false)} disabled={busyId === '__new__'}>
                  <Text style={styles.backText}>Back</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.createBtn, (!newName.trim() || busyId === '__new__') && { opacity: 0.5 }]}
                  onPress={createWithItems}
                  disabled={!newName.trim() || busyId === '__new__'}
                >
                  {busyId === '__new__' ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.createBtnText}>Create</Text>}
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <ScrollView style={{ maxHeight: 280 }}>
              {lists.map((list) => (
                <TouchableOpacity key={list.id} style={styles.row} onPress={() => addToList(list)} disabled={!!busyId}>
                  <Text style={styles.rowName}>{list.name || 'Untitled list'}</Text>
                  {busyId === list.id
                    ? <ActivityIndicator size="small" color="#0f766e" />
                    : <Text style={styles.rowCount}>{list.items.length}</Text>}
                </TouchableOpacity>
              ))}
              <TouchableOpacity style={styles.newRow} onPress={() => setCreating(true)} disabled={!!busyId}>
                <Text style={styles.newText}>+ New list</Text>
              </TouchableOpacity>
            </ScrollView>
          )}

          <TouchableOpacity style={styles.cancel} onPress={onClose}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  card: { backgroundColor: '#fff', borderRadius: 18, padding: 20, width: '100%', maxWidth: 420 },
  title: { fontSize: 18, fontWeight: '800', color: '#115e59' },
  subtitle: { color: '#5e6a63', fontSize: 13, marginTop: 2, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: '#f0ebe0' },
  rowName: { flex: 1, fontWeight: '600', color: '#1f2421' },
  rowCount: { color: '#9ca3af', fontWeight: '600', fontSize: 13 },
  newRow: { paddingVertical: 14 },
  newText: { color: '#0f766e', fontWeight: '700' },
  createBox: { paddingVertical: 8 },
  input: { borderWidth: 1, borderColor: '#e4d9c5', borderRadius: 10, padding: 12, marginBottom: 14 },
  createActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backText: { color: '#5e6a63', fontWeight: '700', paddingVertical: 10, paddingHorizontal: 6 },
  createBtn: { backgroundColor: '#0f766e', borderRadius: 10, paddingVertical: 12, paddingHorizontal: 22, alignItems: 'center', justifyContent: 'center', minWidth: 96 },
  createBtnText: { color: '#fff', fontWeight: '700' },
  cancel: { marginTop: 16, alignItems: 'center' },
  cancelText: { color: '#5e6a63', fontWeight: '700' },
});
