import { useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Order, Reviewable, shop, Tracking } from '../api/shop';
import { dayTime, won } from '../format';
import { messageOf, useLoad } from '../hooks';
import type { ScreenProps } from '../navigation';
import { Box, Button, colors, ErrorText, Field, Loading, Message, Row, styles } from '../ui';
import { Steps } from './Steps';

type Loaded = { order: Order; tracking: Tracking; reviewable: Reviewable[]; bank: string };

/** 주문 보기: steps, parcels (배송 조회), what was ordered and paid, reviews of received products, the history. */
export function OrderScreen({ route, navigation }: ScreenProps<'Order'>) {
  const { id, placed } = route.params;
  const { data, error, reload } = useLoad<Loaded>(async () => {
    const [order, tracking, reviewable, bank] = await Promise.all([
      shop.order(id), shop.tracking(id), shop.reviewable(id), shop.bankAccount(),
    ]);
    return { order, tracking, reviewable, bank: bank.account };
  }, [id]);
  const [writing, setWriting] = useState<Reviewable | null>(null);

  if (error && !data) {
    return <Message text={error} action={{ title: '다시 불러오기', onPress: reload }} />;
  }
  if (!data) {
    return <Loading />;
  }
  const { order, tracking, reviewable, bank } = data;
  const card = order.paymentMethod === 'CARD';
  const waiting = order.status === 'AWAITING_DEPOSIT';

  function cancel() {
    Alert.alert('주문을 취소할까요?', undefined, [
      { text: '아니요' },
      { text: '취소하기', style: 'destructive', onPress: () => shop.cancel(id).then(reload).catch(problem => Alert.alert('취소하지 못했어요', messageOf(problem))) },
    ]);
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {placed && order.status !== 'CANCELED' ? (
        <Box><Text style={local.done}>{card && !waiting ? '결제했어요. 주문이 접수됐어요.' : '주문했어요.'}</Text></Box>
      ) : null}
      {waiting ? (
        <Box title={card ? '결제 대기' : '입금 안내'}>
          {card ? (
            <>
              <Text style={styles.muted}>{order.depositDueAt ? `${dayTime(order.depositDueAt)}까지 결제하지 않으면 주문이 취소돼요.` : ''}</Text>
              <View style={{ marginTop: 10 }}><Button primary title={`${won(order.total)} 결제하기`} onPress={() => navigation.navigate('Pay', { orderId: id })} /></View>
            </>
          ) : (
            <>
              <Row left="입금할 계좌" right={bank || '쇼핑몰에 문의해 주세요'} />
              <Row left="입금할 금액" right={won(order.total)} strong />
              <Row left="입금자" right={order.depositorName ?? ''} />
              {order.depositDueAt ? <Text style={styles.muted}>{dayTime(order.depositDueAt)}까지 입금하지 않으면 주문이 취소돼요.</Text> : null}
            </>
          )}
        </Box>
      ) : null}
      <Box title="진행">
        <Text style={styles.muted}>{order.statusLabel}</Text>
        <Steps steps={tracking.steps} />
      </Box>
      {tracking.delivery && tracking.delivery.parcels.length > 0 ? (
        <Box title="배송·설치">
          {tracking.delivery.parcels.map(parcel => (
            <View key={parcel.id} style={local.parcel}>
              <View style={{ flex: 1 }}>
                <Text style={local.strong}>{parcel.carrier} {parcel.invoice}</Text>
                <Text style={styles.muted}>{parcel.items.join(', ')}</Text>
                {parcel.delivered ? <Text style={styles.muted}>배송 완료</Text> : null}
              </View>
              {parcel.trackingLink ? <Button small title="배송 조회 ↗" onPress={() => Linking.openURL(parcel.trackingLink!)} /> : null}
            </View>
          ))}
        </Box>
      ) : null}
      <Box title="주문 상품">
        {order.items.map((item, index) => (
          <Row key={index} left={`${item.name} ×${item.quantity}${item.install ? ' (설치까지)' : ''}`}
            right={won((item.unitPrice + item.installFee) * item.quantity)} />
        ))}
        <Row left="배송비" right={won(order.shippingTotal)} />
        {order.extraShipping > 0 ? <Row left="추가 배송비" right={won(order.extraShipping)} /> : null}
        {order.discountTotal > 0 ? <Row left="쿠폰 할인" right={`-${won(order.discountTotal)}`} /> : null}
        <Row left="결제 금액" right={won(order.total)} strong />
        <Text style={styles.muted}>{card ? '카드·간편결제' : '무통장 입금'}</Text>
        {reviewable.length > 0 ? (
          <View style={local.reviewButtons}>
            {reviewable.map(item => (
              <Button key={item.itemId} small title={`${item.name} ${item.reviewId ? '후기 고치기' : '후기 쓰기'}`}
                onPress={() => setWriting(item)} />
            ))}
          </View>
        ) : null}
      </Box>
      {writing ? <ReviewForm orderId={id} item={writing} done={() => { setWriting(null); reload(); }} /> : null}
      {order.cancelable ? <Box><Button title="주문 취소" onPress={cancel} /></Box> : null}
      <Box title="받는 분">
        <Row left="이름" right={order.recipientName} />
        <Row left="휴대폰" right={order.maskedAt ? '가림' : order.phone} />
        <Row left="주소" right={order.maskedAt ? '가림' : `(${order.postcode}) ${order.address1} ${order.address2 ?? ''}`.trim()} />
        {order.maskedAt ? <Text style={styles.muted}>보관 기간이 지나 주소와 연락처를 가렸어요.</Text> : null}
      </Box>
      <Box title="상태 기록">
        {tracking.history.map((line, index) => (
          <View key={index} style={{ marginBottom: 8 }}>
            <Text style={styles.muted}>{line.when}</Text>
            <Text style={local.history}>{line.text}</Text>
          </View>
        ))}
      </Box>
      <Text style={styles.muted}>반품·교환은 웹 쇼핑몰의 내 주문에서 신청해요.</Text>
    </ScrollView>
  );
}

function ReviewForm({ orderId, item, done }: { orderId: number; item: Reviewable; done: () => void }) {
  const [rating, setRating] = useState(item.rating ?? 0);
  const [content, setContent] = useState(item.content ?? '');
  const [error, setError] = useState<string | null>(null);
  async function save() {
    try {
      await shop.review(orderId, item.itemId, rating, content);
      done();
    } catch (problem) {
      setError(messageOf(problem));
    }
  }
  async function remove() {
    try {
      await shop.deleteReview(item.reviewId!);
      done();
    } catch (problem) {
      setError(messageOf(problem));
    }
  }
  return (
    <Box title={`후기 쓰기 · ${item.name}`}>
      <ErrorText text={error} />
      <View style={local.stars} accessibilityRole="radiogroup" accessibilityLabel="별점">
        {[1, 2, 3, 4, 5].map(star => (
          <Pressable key={star} accessibilityRole="radio" accessibilityLabel={`별 ${star}개`} accessibilityState={{ selected: rating === star }}
            onPress={() => setRating(star)} hitSlop={6}>
            <Text style={[local.star, star <= rating && local.starOn]}>★</Text>
          </Pressable>
        ))}
      </View>
      <Field label="후기 *" value={content} onChangeText={setContent} multiline maxLength={1000} />
      <Text style={[styles.muted, { marginBottom: 10 }]}>닉네임은 가운데를 가려서 보여요(김*매). 고치거나 지울 수 있어요.</Text>
      <Button primary title={item.reviewId ? '후기 고치기' : '후기 올리기'} disabled={rating === 0 || content.trim() === ''} onPress={save} />
      {item.reviewId ? <View style={{ marginTop: 8 }}><Button title="후기 지우기" onPress={remove} /></View> : null}
    </Box>
  );
}

const local = StyleSheet.create({
  done: { fontSize: 16, fontWeight: '700', color: colors.blue },
  parcel: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderTopWidth: 1, borderColor: colors.soft },
  strong: { fontWeight: '700', color: colors.text },
  history: { fontSize: 15, color: colors.text },
  reviewButtons: { gap: 8, marginTop: 12 },
  stars: { flexDirection: 'row', gap: 6, marginBottom: 10 },
  star: { fontSize: 36, color: '#d1d5db' },
  starOn: { color: colors.star },
});
