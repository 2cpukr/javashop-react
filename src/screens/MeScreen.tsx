import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Linking, ScrollView, Text, View } from 'react-native';
import { useAuth } from '../auth';
import { serverUrl, shopName } from '../config';
import type { Stack } from '../navigation';
import { Box, Button, Message, styles } from '../ui';

/** 내 정보: who is signed in, 내 문의, the shop's guides on the web, and signing out. */
export function MeScreen() {
  const { member, signOut } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<Stack>>();
  if (!member) {
    return <Message text={`${shopName}에 로그인해 주세요.`} action={{ title: '로그인', onPress: () => navigation.navigate('Login') }} />;
  }
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Box>
        <Text style={styles.title}>{member.nickname}</Text>
        <Text style={styles.muted}>{member.username}</Text>
      </Box>
      <Box>
        <Button title="내 문의" onPress={() => navigation.navigate('MyQuestions')} />
        <View style={{ height: 10 }} />
        <Button title="반품·교환·환불 안내 ↗" onPress={() => Linking.openURL(`${serverUrl}/shop/returns-policy`)} />
      </Box>
      <Box>
        <Button title="로그아웃" onPress={signOut} />
        <Text style={[styles.muted, { marginTop: 10 }]}>이 앱은 로그인 정보(토큰) 말고는 휴대폰에 저장하지 않아요.</Text>
      </Box>
    </ScrollView>
  );
}
