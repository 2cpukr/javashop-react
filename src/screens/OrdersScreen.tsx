import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { shop } from '../api/shop';
import { useAuth } from '../auth';
import { dayTime, won } from '../format';
import { useLoad } from '../hooks';
import type { Stack } from '../navigation';
import { steps } from '../steps';
import { colors, Loading, Message, styles } from '../ui';
import { Steps } from './Steps';

/** 내 주문: each order with its steps; tap for its page. */
export function OrdersScreen() {
  const { member } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<Stack>>();
  const { data: orders, error, reload } = useLoad(() => (member ? shop.orders() : Promise.resolve(null)), [member]);
  if (!member) {
    return <Message text="로그인하면 주문을 볼 수 있어요." action={{ title: '로그인', onPress: () => navigation.navigate('Login') }} />;
  }
  if (error && !orders) {
    return <Message text={error} action={{ title: '다시 불러오기', onPress: reload }} />;
  }
  if (!orders) {
    return <Loading />;
  }
  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={[styles.content, { gap: 12 }]}
      data={orders}
      keyExtractor={order => String(order.id)}
      ListEmptyComponent={<Text style={styles.muted}>주문이 없어요.</Text>}
      renderItem={({ item: order }) => (
        <Pressable accessibilityRole="button" onPress={() => navigation.navigate('Order', { id: order.id })} style={styles.box}>
          <View style={local.head}>
            <Text style={local.title} numberOfLines={1}>{dayTime(order.createdAt)} · {order.title}</Text>
            <Text style={[local.status, order.status === 'CANCELED' && local.canceled]}>{order.statusLabel}</Text>
          </View>
          <Text style={styles.muted}>{won(order.total)} · {order.paymentMethod === 'CARD' ? '카드' : '무통장'}</Text>
          <Steps steps={steps(order.status, order.paymentMethod === 'CARD')} compact />
        </Pressable>
      )}
    />
  );
}

const local = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  title: { fontWeight: '700', fontSize: 15, flexShrink: 1, color: colors.text },
  status: { fontSize: 12, color: '#1e40af', backgroundColor: '#dbeafe', borderRadius: 10, paddingHorizontal: 8, overflow: 'hidden' },
  canceled: { color: '#374151', backgroundColor: '#e5e7eb' },
});
