import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Cart, shop } from '../api/shop';
import { useAuth } from '../auth';
import { serverUrl } from '../config';
import { won } from '../format';
import { messageOf, useLoad } from '../hooks';
import type { Stack } from '../navigation';
import { Button, colors, Loading, Message, Row, styles } from '../ui';

/** 장바구니: tick the lines to order, change quantities, take lines out. */
export function CartScreen() {
  const { member } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<Stack>>();
  const { data: cart, setData, error, reload } = useLoad(() => (member ? shop.cart() : Promise.resolve(null)), [member]);
  const [off, setOff] = useState<Set<number>>(new Set());

  if (!member) {
    return <Message text="로그인하면 장바구니를 쓸 수 있어요." action={{ title: '로그인', onPress: () => navigation.navigate('Login') }} />;
  }
  if (error && !cart) {
    return <Message text={error} action={{ title: '다시 불러오기', onPress: reload }} />;
  }
  if (!cart) {
    return <Loading />;
  }
  if (cart.lines.length === 0) {
    return <Message text="장바구니가 비었어요." />;
  }
  const chosen = cart.lines.filter(line => line.available && !off.has(line.id));
  const goods = chosen.reduce((sum, line) => sum + (line.price + (line.install ? line.installFee : 0)) * line.quantity, 0);

  async function change(action: Promise<Cart>) {
    try {
      setData(await action);
    } catch (problem) {
      Alert.alert('바꾸지 못했어요', messageOf(problem));
    }
  }

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        {cart.lines.map(line => {
          const on = line.available && !off.has(line.id);
          return (
            <View key={line.id} style={local.line}>
              <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on, disabled: !line.available }}
                accessibilityLabel={`${line.name} 주문하기`} disabled={!line.available}
                onPress={() => setOff(previous => {
                  const next = new Set(previous);
                  if (next.has(line.id)) { next.delete(line.id); } else { next.add(line.id); }
                  return next;
                })}
                style={[local.check, on && local.checkOn]}>
                {on ? <Text style={local.tick}>✓</Text> : null}
              </Pressable>
              {line.photo ? <Image source={{ uri: serverUrl + line.photo }} style={[local.photo, styles.photo]} />
                : <View style={[local.photo, styles.photo]} />}
              <View style={{ flex: 1 }}>
                <Text style={local.name}>{line.name}</Text>
                <Text style={styles.muted}>{line.install ? '설치까지' : '물건만'}{line.available ? '' : ' · 지금 살 수 없음'}</Text>
                <Text style={local.amount}>{won((line.price + (line.install ? line.installFee : 0)) * line.quantity)}</Text>
                <View style={local.actions}>
                  <Button small title="−" onPress={() => line.quantity > 1 && change(shop.setQuantity(line.id, line.quantity - 1))} />
                  <Text style={local.qty}>{line.quantity}</Text>
                  <Button small title="+" onPress={() => change(shop.setQuantity(line.id, line.quantity + 1))} />
                  <Button small title="빼기" onPress={() => change(shop.remove(line.id))} />
                </View>
              </View>
            </View>
          );
        })}
        <View style={{ marginTop: 12 }}>
          <Row left="상품 금액" right={won(goods)} />
          <Row left="배송비" right={cart.freeShipping ? '무료' : '주문서에서 계산'} />
          {cart.freeShippingLeft > 0 ? <Text style={styles.muted}>{won(cart.freeShippingLeft)} 더 담으면 배송비가 무료예요.</Text> : null}
          <Text style={[styles.muted, { marginTop: 8 }]}>고른 상품만 주문해요. 쿠폰은 주문서에서 골라요.</Text>
        </View>
      </ScrollView>
      <View style={styles.bottomBar}>
        <Button primary title={`${chosen.length}개 주문하기`} disabled={chosen.length === 0}
          onPress={() => navigation.navigate('OrderForm', { lines: chosen.map(line => line.id) })} />
      </View>
    </View>
  );
}

const local = StyleSheet.create({
  line: { flexDirection: 'row', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.line, alignItems: 'flex-start' },
  check: { width: 26, height: 26, borderRadius: 6, borderWidth: 2, borderColor: '#9ca3af', alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  checkOn: { backgroundColor: colors.blue, borderColor: colors.blue },
  tick: { color: '#fff', fontWeight: '800' },
  photo: { width: 64, height: 64, borderRadius: 8 },
  name: { fontSize: 15, color: colors.text },
  amount: { fontWeight: '700', marginTop: 2, color: colors.text },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  qty: { minWidth: 24, textAlign: 'center' },
});
