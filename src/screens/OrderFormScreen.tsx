import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { ApiError } from '../api/client';
import { Cart, CouponChoice, CouponOption, CouponOptions, OrderForm, Price, shop } from '../api/shop';
import { won } from '../format';
import { messageOf } from '../hooks';
import type { ScreenProps } from '../navigation';
import { Box, Button, Chip, colors, ErrorText, Field, Loading, Message, Row, styles } from '../ui';

const NO_COUPONS: CouponChoice = { lines: {}, order: null, shipping: null, install: null };

/** 주문서: who receives it, coupons, how it is paid (card or 무통장 입금) and the total. */
export function OrderFormScreen({ route, navigation }: ScreenProps<'OrderForm'>) {
  const { lines } = route.params;
  const [form, setForm] = useState<OrderForm | null>(null);
  const [cart, setCart] = useState<Cart | null>(null);
  const [offers, setOffers] = useState<CouponOptions | null>(null);
  const [bank, setBank] = useState('');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [to, setTo] = useState({ name: '', phone: '', postcode: '', address1: '', address2: '' });
  const [installDate, setInstallDate] = useState('');
  const [installRequest, setInstallRequest] = useState('');
  const [payment, setPayment] = useState<'CARD' | 'BANK'>('BANK');
  const [depositor, setDepositor] = useState('');
  const [keep, setKeep] = useState(true);
  const [agree, setAgree] = useState(false);
  const [coupons, setCoupons] = useState<CouponChoice>(NO_COUPONS);
  const [price, setPrice] = useState<Price | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const key = useRef(`${Date.now()}-${Math.random().toString(36).slice(2)}`).current;

  useEffect(() => {
    Promise.all([shop.orderForm(), shop.cart(), shop.orderCoupons(lines), shop.bankAccount()]).then(([found, inCart, offered, account]) => {
      setForm(found);
      setCart(inCart);
      setOffers(offered);
      setBank(account.account);
      setPayment(found.cardReady ? 'CARD' : 'BANK');
      setInstallDate(found.earliestInstallDate);
      if (found.savedAddress) {
        setTo({ ...found.savedAddress, address2: found.savedAddress.address2 ?? '' });
      }
    }).catch(problem => setLoadError(messageOf(problem)));
  }, [lines]);

  useEffect(() => {
    if (!form) {
      return;
    }
    const timer = setTimeout(() => {
      shop.price(to.postcode, coupons, lines).then(setPrice).catch(() => {});
    }, 300);
    return () => clearTimeout(timer);
  }, [form, to.postcode, coupons, lines]);

  const ordered = useMemo(() => cart?.lines.filter(line => lines.includes(line.id)) ?? [], [cart, lines]);
  const installing = ordered.some(line => line.install);

  if (loadError) {
    return <Message text={loadError} />;
  }
  if (!form || !cart || !offers) {
    return <Loading />;
  }

  async function place() {
    setBusy(true);
    setError(null);
    setFields({});
    try {
      const order = await shop.place({
        ...to, installDate: installing ? installDate : null, installRequest: installing ? installRequest : null,
        depositorName: payment === 'BANK' ? depositor : null, keepAddress: keep, agree,
        coupons, lines, cashReceipt: null, cashReceiptNumber: null, payment: payment === 'CARD' ? 'CARD' : 'BANK_TRANSFER',
      }, key);
      if (payment === 'CARD') {
        navigation.replace('Pay', { orderId: order.id });
      } else {
        navigation.replace('Order', { id: order.id, placed: true });
      }
    } catch (problem) {
      setError(messageOf(problem));
      setFields(problem instanceof ApiError ? problem.fields : {});
    } finally {
      setBusy(false);
    }
  }

  const fieldError = (name: string) => fields[name]?.[0];
  const slot = (title: string, options: CouponOption[] | undefined, chosen: number | null, choose: (id: number | null) => void) =>
    options && options.length > 0 ? (
      <View style={{ marginBottom: 10 }} key={title}>
        <Text style={styles.label}>{title}</Text>
        <View style={styles.chips}>
          <Chip label="쓰지 않음" on={chosen === null} onPress={() => choose(null)} />
          {options.map(option => (
            <Chip key={option.coupon.id} label={`${option.coupon.name} -${won(option.discount)}`}
              on={chosen === option.coupon.id} onPress={() => choose(option.coupon.id)} />
          ))}
        </View>
      </View>
    ) : null;
  const anyCoupon = Object.values(offers.lines).some(list => list.length > 0)
    || offers.order.length > 0 || offers.shipping.length > 0 || offers.install.length > 0;

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <ErrorText text={error} />
        <Box title="주문 상품">
          {ordered.map(line => <Row key={line.id} left={`${line.name} ×${line.quantity}${line.install ? ' (설치까지)' : ''}`}
            right={won((line.price + (line.install ? line.installFee : 0)) * line.quantity)} />)}
        </Box>
        <Box title="받는 분">
          <Field label="이름 *" value={to.name} onChangeText={name => setTo({ ...to, name })} error={fieldError('name')} maxLength={30} />
          <Field label="휴대폰 *" value={to.phone} onChangeText={phone => setTo({ ...to, phone })} keyboardType="phone-pad"
            error={fieldError('phone')} maxLength={20} />
          <Field label="우편번호 *" value={to.postcode} onChangeText={postcode => setTo({ ...to, postcode })} keyboardType="number-pad"
            error={fieldError('postcode')} maxLength={5} />
          <Field label="주소 *" value={to.address1} onChangeText={address1 => setTo({ ...to, address1 })} error={fieldError('address1')} maxLength={200} />
          <Field label="상세 주소" value={to.address2} onChangeText={address2 => setTo({ ...to, address2 })} maxLength={200} />
          <View style={local.inline}>
            <Text style={styles.label}>다음 주문에도 이 배송지 쓰기</Text>
            <Switch value={keep} onValueChange={setKeep} accessibilityLabel="다음 주문에도 이 배송지 쓰기" />
          </View>
        </Box>
        {installing ? (
          <Box title="설치">
            <Field label={`설치 희망일 * (${form.earliestInstallDate}부터, YYYY-MM-DD)`} value={installDate} onChangeText={setInstallDate}
              error={fieldError('installDate')} maxLength={10} />
            <Field label="설치 요청" value={installRequest} onChangeText={setInstallRequest} maxLength={200} />
          </Box>
        ) : null}
        {anyCoupon ? (
          <Box title="쿠폰">
            {ordered.map(line => slot(line.name, offers.lines[String(line.id)], coupons.lines[String(line.id)] ?? null, id => {
              const next = { ...coupons.lines };
              if (id === null) { delete next[String(line.id)]; } else { next[String(line.id)] = id; }
              setCoupons({ ...coupons, lines: next });
            }))}
            {slot('주문 금액', offers.order, coupons.order, id => setCoupons({ ...coupons, order: id }))}
            {slot('배송비', offers.shipping, coupons.shipping, id => setCoupons({ ...coupons, shipping: id }))}
            {slot('설치비', offers.install, coupons.install, id => setCoupons({ ...coupons, install: id }))}
          </Box>
        ) : null}
        <Box title="결제 방법">
          {form.cardReady ? (
            <PayOption on={payment === 'CARD'} onPress={() => setPayment('CARD')} title="카드·간편결제" note="토스페이먼츠" />
          ) : null}
          <PayOption on={payment === 'BANK'} onPress={() => setPayment('BANK')} title="무통장 입금" note={bank} />
          {payment === 'CARD' ? (
            <Text style={local.cardNote}>결제하기를 누르면 앱 안에서 토스페이먼츠 결제 창이 열려요. 토스페이·카카오페이 앱으로 넘어갔다 돌아와요.</Text>
          ) : (
            <Field label="입금자 이름 *" value={depositor} onChangeText={setDepositor} error={fieldError('depositorName')} maxLength={30} />
          )}
        </Box>
        {price ? (
          <Box>
            <Row left="상품 금액" right={won(price.goods)} />
            {price.installation > 0 ? <Row left="설치비" right={won(price.installation)} /> : null}
            <Row left="배송비" right={price.freeShipping ? '무료' : won(price.shipping)} />
            {price.extraShipping > 0 ? <Row left={`추가 배송비${price.extraRegion ? ` (${price.extraRegion})` : ''}`} right={won(price.extraShipping)} /> : null}
            {price.discount > 0 ? <Row left="쿠폰 할인" right={`-${won(price.discount)}`} /> : null}
            <Row left="결제 금액" right={won(price.total)} strong />
            {price.error ? <Text style={styles.error}>{price.error}</Text> : null}
          </Box>
        ) : null}
        <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: agree }} onPress={() => setAgree(!agree)} style={local.agree}>
          <View style={[local.box, agree && local.boxOn]}>{agree ? <Text style={local.tick}>✓</Text> : null}</View>
          <Text style={[styles.label, { flex: 1 }]}>주문 내용을 확인했고, 쇼핑몰 이용약관과 개인정보(배송지·연락처) 수집·이용에 동의합니다.</Text>
        </Pressable>
        {fieldError('agree') ? <Text style={styles.error}>{fieldError('agree')}</Text> : null}
      </ScrollView>
      <View style={styles.bottomBar}>
        <Button primary disabled={busy || !agree}
          title={`${price ? won(price.total) : ''} ${payment === 'CARD' ? '결제하기' : '주문하기'}`.trim()} onPress={place} />
      </View>
    </View>
  );
}

function PayOption({ on, onPress, title, note }: { on: boolean; onPress: () => void; title: string; note: string }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={onPress} style={[local.pay, on && local.payOn]}>
      <Text style={local.payTitle}>{on ? '● ' : '○ '}{title}</Text>
      <Text style={styles.muted} numberOfLines={1}>{note}</Text>
    </Pressable>
  );
}

const local = StyleSheet.create({
  inline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pay: { borderWidth: 1, borderColor: colors.line, borderRadius: 10, padding: 14, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  payOn: { borderColor: colors.blue, backgroundColor: colors.paleBlue },
  payTitle: { fontSize: 15, color: colors.text },
  cardNote: { color: colors.blue, fontSize: 13, lineHeight: 19, marginTop: 4 },
  agree: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginTop: 4 },
  box: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: '#9ca3af', alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.blue, borderColor: colors.blue },
  tick: { color: '#fff', fontWeight: '800' },
});
