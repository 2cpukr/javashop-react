import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CouponBox, shop, ZoneCoupon } from '../api/shop';
import { useAuth } from '../auth';
import { messageOf, useLoad } from '../hooks';
import type { Stack } from '../navigation';
import { Box, Button, Chip, colors, Loading, Message, styles } from '../ui';

/** 쿠폰: 쿠폰함 (coupons to use, used and past ones) and 쿠폰존 (coupons to take). */
export function CouponsScreen() {
  const { member } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<Stack>>();
  const [zoneTab, setZoneTab] = useState(false);
  const { data, error, reload, setData } = useLoad<{ box: CouponBox; zone: ZoneCoupon[] } | null>(async () => (
    member ? { box: await shop.coupons(), zone: await shop.zone() } : null
  ), [member]);
  if (!member) {
    return <Message text="로그인하면 쿠폰을 볼 수 있어요." action={{ title: '로그인', onPress: () => navigation.navigate('Login') }} />;
  }
  if (error && !data) {
    return <Message text={error} action={{ title: '다시 불러오기', onPress: reload }} />;
  }
  if (!data) {
    return <Loading />;
  }
  async function take(coupon: ZoneCoupon) {
    try {
      const box = await shop.take(coupon.id);
      setData({ box, zone: data!.zone.map(item => (item.id === coupon.id ? { ...item, taken: true } : item)) });
    } catch (problem) {
      Alert.alert('받지 못했어요', messageOf(problem));
    }
  }
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={[styles.chips, { marginBottom: 12 }]}>
        <Chip label={`쿠폰함 ${data.box.usable.length}`} on={!zoneTab} onPress={() => setZoneTab(false)} />
        <Chip label="쿠폰존" on={zoneTab} onPress={() => setZoneTab(true)} />
      </View>
      {zoneTab ? (
        data.zone.length === 0 ? <Text style={styles.muted}>받을 수 있는 쿠폰이 없어요.</Text> : data.zone.map(coupon => (
          <Box key={coupon.id}>
            <Text style={local.name}>{coupon.name}</Text>
            <Text style={local.off}>{coupon.discountLabel}</Text>
            <Text style={styles.muted}>{coupon.appliesTo}</Text>
            <View style={{ marginTop: 10 }}>
              <Button small title={coupon.taken ? '받았어요' : '받기'} disabled={coupon.taken} onPress={() => take(coupon)} />
            </View>
          </Box>
        ))
      ) : (
        <>
          {data.box.usable.length === 0 ? <Text style={styles.muted}>쓸 수 있는 쿠폰이 없어요.</Text> : data.box.usable.map(coupon => (
            <Box key={coupon.id}>
              <Text style={local.name}>{coupon.name}</Text>
              <Text style={styles.muted}>{coupon.targetName ? `${coupon.targetName} · ` : ''}{coupon.endsOn ? `${coupon.endsOn}까지` : '기한 없음'}</Text>
            </Box>
          ))}
          {data.box.past.length > 0 ? <Text style={[styles.label, { marginTop: 12 }]}>쓴 쿠폰·지난 쿠폰</Text> : null}
          {data.box.past.map((coupon, index) => (
            <Text key={index} style={[styles.muted, { paddingVertical: 4 }]}>{coupon.name} · {coupon.discountShort}</Text>
          ))}
          <Text style={[styles.muted, { marginTop: 12 }]}>쿠폰은 주문서에서 골라 써요.</Text>
        </>
      )}
    </ScrollView>
  );
}

const local = StyleSheet.create({
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  off: { fontSize: 18, fontWeight: '800', color: colors.blue, marginVertical: 4 },
});
