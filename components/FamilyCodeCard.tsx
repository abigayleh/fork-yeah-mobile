import { useState } from 'react';
import { ActivityIndicator, Alert, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchFamilyCode, regenerateFamilyCode } from '../lib/familyApi';

// The family's 6-digit join code, with Share and New code. The server mints it on
// first read; a null code (demo account) hides the card.
export default function FamilyCodeCard({ familyId }: { familyId: string }) {
  const queryClient = useQueryClient();
  const queryKey = ['familyCode', familyId];
  const { data: code, isLoading, error } = useQuery({ queryKey, queryFn: fetchFamilyCode });
  const [rotating, setRotating] = useState(false);

  const share = () => {
    if (code) Share.share({ message: `Join my family on Whats for Dinner? with the code ${code}` });
  };

  const rotate = async () => {
    setRotating(true);
    try {
      queryClient.setQueryData(queryKey, await regenerateFamilyCode());
    } catch (e) {
      Alert.alert('Error', (e as { message?: string }).message ?? 'Could not make a new code.');
    } finally {
      setRotating(false);
    }
  };

  const confirmRotate = () => Alert.alert('New family code', 'Your current code will stop working.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'New code', style: 'destructive', onPress: rotate },
  ]);

  if (isLoading) return <ActivityIndicator style={styles.card} color="#0f766e" />;
  if (error) return <Text style={styles.error}>{(error as Error).message}</Text>;
  if (!code) return null;

  return (
    <View style={styles.card}>
      <Text style={styles.label}>Family code</Text>
      <Text style={styles.code} selectable>{code}</Text>
      <Text style={styles.hint}>Share this code so family members can join from their Family tab.</Text>
      <View style={styles.actions}>
        <TouchableOpacity style={styles.shareBtn} onPress={share}>
          <Text style={styles.shareText}>Share</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.newBtn} onPress={confirmRotate} disabled={rotating}>
          {rotating ? <ActivityIndicator size="small" color="#0f766e" /> : <Text style={styles.newText}>New code</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 16, marginBottom: 16, padding: 16, borderRadius: 14, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e4d9c5' },
  label: { fontSize: 13, fontWeight: '700', color: '#5e6a63' },
  code: { fontSize: 34, fontWeight: '800', color: '#115e59', letterSpacing: 6, marginVertical: 6 },
  hint: { color: '#5e6a63', fontSize: 13 },
  actions: { flexDirection: 'row', gap: 12, marginTop: 14 },
  shareBtn: { flex: 1, backgroundColor: '#0f766e', borderRadius: 10, padding: 10, alignItems: 'center' },
  shareText: { color: '#fff', fontWeight: '700' },
  newBtn: { flex: 1, borderWidth: 1, borderColor: '#0f766e', borderRadius: 10, padding: 10, alignItems: 'center' },
  newText: { color: '#0f766e', fontWeight: '700' },
  error: { color: '#9f1239', paddingHorizontal: 16, marginBottom: 8 },
});
