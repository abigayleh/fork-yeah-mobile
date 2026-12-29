import { useEffect, useState } from 'react';
import { View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../contexts/AuthContext';
import SettingsPanel from '../../../components/SettingsPanel';
import FamilyCodeCard from '../../../components/FamilyCodeCard';

type FamilyMember = { id?: string; userId?: string; name?: string; email?: string };

export default function FamilyScreen() {
  const { user, getCurrentUserProfile, getFamilyForCurrentUser, getUsersByIds, joinFamily, removeFamilyMember } = useAuth();

  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [familyId, setFamilyId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [joinOpen, setJoinOpen] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState('');

  const [removingId, setRemovingId] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const loadFamily = async () => {
    if (!user) { setLoading(false); return; }
    setLoading(true);
    setError('');
    try {
      const profile = await getCurrentUserProfile();
      setFamilyId(String(profile?.familyId ?? ''));
      if (!profile?.familyId) { setMembers([]); return; }

      const familyData = await getFamilyForCurrentUser();
      const userIds: string[] = Array.isArray(familyData?.users)
        ? (familyData.users as unknown[])
            .map((m) => typeof m === 'string' ? m.trim() : '')
            .filter(Boolean)
        : [];

      setMembers((await getUsersByIds(userIds) ?? []) as FamilyMember[]);
    } catch (e) {
      setError((e as { message?: string }).message ?? 'Could not load family.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadFamily(); }, [user]);

  const submitJoin = async () => {
    setJoining(true);
    setJoinError('');
    try {
      await joinFamily(joinCode);
      setJoinOpen(false);
      await loadFamily();
    } catch (e) {
      setJoinError((e as { message?: string }).message ?? 'Could not join that family.');
    } finally {
      setJoining(false);
    }
  };

  // Only ask when leaving would split you from other people.
  const handleJoin = () => {
    if (members.length <= 1) return submitJoin();
    Alert.alert('Switch families?', "You'll leave your current family. Your own recipes and lists move with you.", [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Join', style: 'destructive', onPress: submitJoin },
    ]);
  };

  const closeJoin = () => !joining && setJoinOpen(false);

  const handleRemove = (member: FamilyMember) => {
    const memberId = member.userId ?? member.id ?? '';
    if (!memberId || memberId === user?.uid) return;

    Alert.alert(
      'Remove Member',
      `Remove ${member.name ?? member.email ?? 'this member'} from your family?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove', style: 'destructive', onPress: async () => {
            setRemovingId(memberId);
            try {
              await removeFamilyMember(memberId);
              setMembers((prev) => prev.filter((m) => (m.userId ?? m.id) !== memberId));
            } catch (e) {
              Alert.alert('Error', (e as { message?: string }).message ?? 'Could not remove member.');
            } finally {
              setRemovingId('');
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.heading}>My Family</Text>
      </View>

      <Text style={styles.subtitle}>Family members share saved recipes and meal plans.</Text>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      {familyId ? <FamilyCodeCard familyId={familyId} /> : null}

      {loading ? (
        <ActivityIndicator style={styles.loader} size="large" color="#0f766e" />
      ) : (
        <FlatList
          data={members}
          keyExtractor={(item, i) => String(item.userId ?? item.id ?? i)}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const memberId = item.userId ?? item.id ?? '';
            const isMe = memberId === user?.uid;
            const isRemoving = removingId === memberId;
            return (
              <View style={styles.memberRow}>
                <View style={styles.memberInfo}>
                  <Text style={styles.memberName}>{item.name ?? 'Unnamed member'}</Text>
                  {item.email ? <Text style={styles.memberEmail}>{item.email}</Text> : null}
                </View>
                {isMe ? (
                  <TouchableOpacity onPress={() => setSettingsOpen(true)} hitSlop={8}>
                    <Ionicons name="settings-outline" size={22} color="#0f766e" />
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity onPress={() => handleRemove(item)} disabled={isRemoving} hitSlop={8}>
                    {isRemoving ? (
                      <ActivityIndicator size="small" color="#9f1239" />
                    ) : (
                      <Ionicons name="trash-outline" size={22} color="#9f1239" />
                    )}
                  </TouchableOpacity>
                )}
              </View>
            );
          }}
          ListEmptyComponent={<Text style={styles.emptyText}>No family members yet.</Text>}
        />
      )}

      <View style={styles.footer}>
        <TouchableOpacity style={styles.inviteBtn} onPress={() => { setJoinError(''); setJoinCode(''); setJoinOpen(true); }}>
          <Text style={styles.inviteBtnText}>Join a Family</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={joinOpen} transparent animationType="fade" onRequestClose={closeJoin}>
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={closeJoin}>
          <TouchableOpacity style={styles.modalCard} activeOpacity={1}>
            <Text style={styles.modalTitle}>Join a Family</Text>
            <Text style={styles.modalSubtitle}>Enter the 6-digit code from a family member's Family tab.</Text>
            {joinError ? <Text style={styles.modalError}>{joinError}</Text> : null}
            <TextInput
              style={[styles.input, styles.codeInput]}
              value={joinCode}
              onChangeText={(text) => setJoinCode(text.replace(/\D/g, '').slice(0, 6))}
              placeholder="123456"
              keyboardType="number-pad"
              autoFocus
            />
            <TouchableOpacity style={[styles.inviteBtn, (joining || joinCode.length !== 6) && styles.disabled]} onPress={handleJoin} disabled={joining || joinCode.length !== 6}>
              <Text style={styles.inviteBtnText}>{joining ? 'Joining...' : 'Join'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelBtn} onPress={closeJoin}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      <Modal visible={settingsOpen} transparent animationType="fade" onRequestClose={() => setSettingsOpen(false)}>
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={() => setSettingsOpen(false)}>
          <TouchableOpacity style={styles.modalCard} activeOpacity={1}>
            <Text style={styles.modalTitle}>Settings</Text>
            <SettingsPanel />
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#fffaf0' },
  header: { padding: 16, paddingTop: 56, marginBottom: 4 },
  heading: { fontSize: 26, fontWeight: '800', color: '#115e59' },
  subtitle: { color: '#5e6a63', paddingHorizontal: 16, marginBottom: 16 },
  errorText: { color: '#9f1239', paddingHorizontal: 16, marginBottom: 8 },
  loader: { marginTop: 40 },
  list: { paddingHorizontal: 16, paddingBottom: 20 },
  memberRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#e4d9c5' },
  memberInfo: { flex: 1 },
  memberName: { fontWeight: '700', color: '#1f2421', fontSize: 15 },
  memberEmail: { color: '#5e6a63', fontSize: 13, marginTop: 2 },
  emptyText: { textAlign: 'center', color: '#5e6a63', marginTop: 40 },
  footer: { padding: 16 },
  inviteBtn: { backgroundColor: '#0f766e', borderRadius: 12, padding: 14, alignItems: 'center' },
  inviteBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalCard: { backgroundColor: '#fff', borderRadius: 18, padding: 24, width: '100%', maxWidth: 400 },
  modalTitle: { fontSize: 20, fontWeight: '800', color: '#115e59', marginBottom: 6 },
  modalSubtitle: { color: '#5e6a63', marginBottom: 16 },
  input: { borderWidth: 1, borderColor: '#e4d9c5', borderRadius: 10, padding: 12, marginBottom: 14, backgroundColor: '#fff' },
  codeInput: { fontSize: 24, letterSpacing: 6, textAlign: 'center' },
  modalError: { color: '#9f1239', marginBottom: 10 },
  disabled: { opacity: 0.7 },
  cancelBtn: { marginTop: 10, alignItems: 'center' },
  cancelBtnText: { color: '#5e6a63', fontWeight: '600' },
});
