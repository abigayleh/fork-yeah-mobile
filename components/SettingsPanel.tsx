import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import DeleteAccount from './DeleteAccount';

export default function SettingsPanel() {
  const { user, logOut } = useAuth();

  const handleLogOut = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: () => logOut() },
    ]);
  };

  return (
    <View>
      {user ? (
        <>
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogOut}>
            <Text style={styles.logoutText}>Log Out</Text>
          </TouchableOpacity>
          <DeleteAccount />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  logoutBtn: { marginTop: 16, borderWidth: 1, borderColor: '#e4d9c5', borderRadius: 12, padding: 14, alignItems: 'center', backgroundColor: '#fff' },
  logoutText: { color: '#9f1239', fontWeight: '700' },
});
