import { useState } from 'react';
import { Linking, ScrollView, Text, View } from 'react-native';
import { useAuth } from '../auth';
import { serverUrl, shopName } from '../config';
import { messageOf } from '../hooks';
import type { ScreenProps } from '../navigation';
import { Box, Button, ErrorText, Field, styles } from '../ui';

/** 로그인: the community's account (javaboard's app sign-in). Joining is on the web. */
export function LoginScreen({ navigation }: ScreenProps<'Login'>) {
  const { signIn } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit() {
    setBusy(true);
    try {
      await signIn(username.trim(), password);
      navigation.goBack();
    } catch (problem) {
      setError(messageOf(problem));
    } finally {
      setBusy(false);
    }
  }
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Box title={`${shopName} 로그인`}>
        <ErrorText text={error} />
        <Field label="아이디" value={username} onChangeText={setUsername} autoCapitalize="none" autoComplete="username" />
        <Field label="비밀번호" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" onSubmitEditing={submit} />
        <Button primary title="로그인" onPress={submit} disabled={busy || !username || !password} />
        <View style={{ height: 12 }} />
        <Text style={styles.muted}>커뮤니티와 같은 계정이에요. 가입과 비밀번호 찾기는 웹에서 해요.</Text>
        <View style={{ height: 8 }} />
        <Button small title="웹에서 가입하기 ↗" onPress={() => Linking.openURL(`${serverUrl}/register`)} />
      </Box>
    </ScrollView>
  );
}
