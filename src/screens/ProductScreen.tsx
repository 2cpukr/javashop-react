import { useEffect, useMemo, useState } from 'react';
import { Alert, Image, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Cart, Product, Question, Review, ReviewSummary, shop } from '../api/shop';
import { useAuth } from '../auth';
import { serverUrl } from '../config';
import { day, plainText, stars, won } from '../format';
import { messageOf } from '../hooks';
import type { ScreenProps } from '../navigation';
import { Box, Button, Chip, colors, ErrorText, Field, Loading, Message, styles } from '../ui';

type Tab = 'desc' | 'reviews' | 'questions';

/** 상품 보기: photos, price, options (a value per option name, an extra), quantity, and 설명·후기·문의. */
export function ProductScreen({ route, navigation }: ScreenProps<'Product'>) {
  const { id } = route.params;
  const { member } = useAuth();
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [values, setValues] = useState<string[]>([]);
  const [extraId, setExtraId] = useState<number | null>(null);
  const [install, setInstall] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [tab, setTab] = useState<Tab>('desc');
  const [summary, setSummary] = useState<ReviewSummary | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    shop.product(id).then(found => {
      setProduct(found);
      setValues(found.options.groups.map(() => ''));
      navigation.setOptions({ title: found.name });
    }).catch(problem => setError(messageOf(problem)));
    shop.reviews(id).then(found => setSummary(found.summary)).catch(() => {});
  }, [id, navigation]);

  const choice = useMemo(() => {
    if (!product || product.options.groups.length === 0) {
      return null;
    }
    return product.options.choices.find(option => option.label === values.join(' / ')) ?? null;
  }, [product, values]);

  if (error) {
    return <Message text={error} />;
  }
  if (!product) {
    return <Loading />;
  }
  const options = product.options;
  const needsChoice = options.groups.length > 0;
  const extra = options.extras.find(option => option.id === extraId) ?? null;
  const unit = product.price + (choice?.price ?? 0) + (install ? product.installFee : 0);
  const total = (unit + (extra?.price ?? 0)) * quantity;
  const soldOut = product.soldOut || (choice !== null && choice.stock <= 0);

  async function put(buy: boolean) {
    if (!member) {
      navigation.navigate('Login');
      return;
    }
    if (needsChoice && !choice) {
      Alert.alert('옵션을 골라 주세요', options.groups.map(group => group.name).join(', '));
      return;
    }
    setBusy(true);
    try {
      let cart: Cart = await shop.add(product!.id, choice?.id ?? null, install, quantity);
      const lines = [lineOf(cart, product!.id, choice?.id ?? null)];
      if (extra) {
        cart = await shop.add(product!.id, extra.id, false, quantity);
        lines.push(lineOf(cart, product!.id, extra.id));
      }
      if (buy) {
        navigation.navigate('OrderForm', { lines: lines.filter((line): line is number => line !== null) });
      } else {
        Alert.alert('장바구니에 담았어요', undefined, [
          { text: '계속 보기' },
          { text: '장바구니 가기', onPress: () => navigation.navigate('Tabs', { screen: 'Cart' } as never) },
        ]);
      }
    } catch (problem) {
      Alert.alert('담지 못했어요', messageOf(problem));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
          {product.photos.length === 0
            ? <View style={[local.photo, styles.photo]} />
            : product.photos.map(photo => (
              <Image key={photo} source={{ uri: serverUrl + photo }} style={[local.photo, styles.photo]} accessibilityLabel={product.name} />
            ))}
        </ScrollView>
        <View style={{ padding: 16 }}>
          <Text style={styles.title}>{product.name}</Text>
          <Text style={styles.price}>{won(product.price)}</Text>
          <Text style={[styles.muted, { marginTop: 4 }]}>
            배송비 {product.shippingFee === 0 ? '무료' : won(product.shippingFee)}
            {summary && summary.count > 0 ? `  ·  ★ ${summary.average.toFixed(1)} (${summary.count})` : ''}
          </Text>
          {options.groups.map((group, index) => (
            <View key={group.name} style={local.group}>
              <Text style={styles.label}>{group.name} (필수)</Text>
              <View style={styles.chips}>
                {group.values.map(value => (
                  <Chip key={value} label={value} on={values[index] === value}
                    onPress={() => setValues(previous => previous.map((old, at) => (at === index ? value : old)))} />
                ))}
              </View>
            </View>
          ))}
          {choice ? (
            <Text style={[styles.muted, { marginTop: 6 }]}>
              {choice.label}{choice.price > 0 ? ` (+${won(choice.price)})` : ''}{choice.stock <= 0 ? ' · 품절' : choice.stock <= 5 ? ` · 남은 ${choice.stock}개` : ''}
            </Text>
          ) : null}
          {options.extras.length > 0 ? (
            <View style={local.group}>
              <Text style={styles.label}>추가 상품 (선택)</Text>
              <View style={styles.chips}>
                <Chip label="고르지 않음" on={extraId === null} onPress={() => setExtraId(null)} />
                {options.extras.map(option => (
                  <Chip key={option.id} label={`${option.label} +${won(option.price)}`} on={extraId === option.id}
                    disabled={option.stock <= 0} onPress={() => setExtraId(option.id)} />
                ))}
              </View>
            </View>
          ) : null}
          {product.installAvailable ? (
            <View style={[local.group, local.inline]}>
              <Text style={styles.label}>설치까지 (+{won(product.installFee)})</Text>
              <Switch value={install} onValueChange={setInstall} accessibilityLabel="설치까지" />
            </View>
          ) : null}
          <View style={[local.group, local.inline]}>
            <Text style={styles.label}>수량</Text>
            <View style={local.stepper}>
              <Button small title="−" onPress={() => setQuantity(Math.max(1, quantity - 1))} />
              <Text style={local.qty} accessibilityLabel={`수량 ${quantity}`}>{quantity}</Text>
              <Button small title="+" onPress={() => setQuantity(Math.min(99, quantity + 1))} />
            </View>
          </View>
          <View style={[local.inline, local.total]}>
            <Text style={styles.strong}>합계</Text>
            <Text style={styles.strong}>{won(total)}</Text>
          </View>
        </View>
        <View style={local.tabs}>
          <Chip label="상품 설명" on={tab === 'desc'} onPress={() => setTab('desc')} />
          <Chip label={`후기 ${summary?.count ?? 0}`} on={tab === 'reviews'} onPress={() => setTab('reviews')} />
          <Chip label="문의" on={tab === 'questions'} onPress={() => setTab('questions')} />
        </View>
        <View style={{ paddingHorizontal: 16 }}>
          {tab === 'desc' ? (
            <Text style={local.desc}>
              {product.descriptionHtml ? plainText(product.descriptionHtml) : product.description || '설명이 없어요.'}
            </Text>
          ) : tab === 'reviews' ? <Reviews productId={product.id} summary={summary} /> : <Questions productId={product.id} />}
        </View>
      </ScrollView>
      <View style={styles.bottomBar}>
        {soldOut ? <Button title="품절" onPress={() => {}} disabled /> : (
          <>
            <Button title="장바구니" onPress={() => put(false)} disabled={busy} />
            <Button title="바로 구매" primary onPress={() => put(true)} disabled={busy} />
          </>
        )}
      </View>
    </View>
  );
}

function lineOf(cart: Cart, productId: number, optionId: number | null): number | null {
  return cart.lines.find(line => line.productId === productId && (line.optionId ?? null) === optionId)?.id ?? null;
}

function Reviews({ productId, summary }: { productId: number; summary: ReviewSummary | null }) {
  const [items, setItems] = useState<Review[] | null>(null);
  useEffect(() => { shop.reviews(productId).then(found => setItems(found.items)).catch(() => setItems([])); }, [productId]);
  if (!items) {
    return <Loading />;
  }
  return (
    <View>
      {summary && summary.count > 0 ? (
        <View style={local.summary}>
          <Text style={local.average}>{summary.average.toFixed(1)}</Text>
          <View>
            <Text style={styles.stars}>{stars(summary.average)}</Text>
            <Text style={styles.muted}>산 분 {summary.count}명이 남겼어요</Text>
          </View>
        </View>
      ) : null}
      {items.length === 0 ? <Text style={styles.muted}>아직 후기가 없어요.</Text> : items.map(review => (
        <View key={review.id} style={local.item}>
          <Text style={styles.muted}>
            <Text style={styles.stars}>{stars(review.rating)}</Text> {review.name} · {day(review.createdAt)}{review.option ? ` · ${review.option}` : ''}
          </Text>
          <Text style={local.body}>{review.content}</Text>
          {review.reply ? <Text style={local.reply}><Text style={{ fontWeight: '700' }}>쇼핑몰 답변</Text> · {review.reply}</Text> : null}
        </View>
      ))}
      <Text style={[styles.muted, { marginTop: 12 }]}>후기는 이 상품을 받은 회원만 주문마다 한 번 쓸 수 있어요. 내 주문에서 써 주세요.</Text>
    </View>
  );
}

function Questions({ productId }: { productId: number }) {
  const { member } = useAuth();
  const [items, setItems] = useState<Question[] | null>(null);
  const [content, setContent] = useState('');
  const [secret, setSecret] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const load = () => shop.questions(productId).then(found => setItems(found.items)).catch(() => setItems([]));
  useEffect(() => { load(); }, [productId]); // eslint-disable-line react-hooks/exhaustive-deps
  async function ask() {
    try {
      await shop.ask(productId, content, secret);
      setContent('');
      setError(null);
      load();
    } catch (problem) {
      setError(messageOf(problem));
    }
  }
  if (!items) {
    return <Loading />;
  }
  return (
    <View>
      {items.length === 0 ? <Text style={styles.muted}>아직 문의가 없어요.</Text> : items.map(question => (
        <View key={question.id} style={local.item}>
          <View style={local.inlineStart}>
            <Text style={[local.state, question.answered && local.stateDone]}>{question.answered ? '답변 완료' : '답변 대기'}</Text>
            <Text style={styles.muted}>{question.secret ? '🔒 비밀 문의 · ' : ''}{question.name} · {day(question.createdAt)}</Text>
          </View>
          <Text style={local.body}>{question.readable ? question.content : '쓴 분과 쇼핑몰만 볼 수 있어요.'}</Text>
          {question.answer ? <Text style={local.reply}><Text style={{ fontWeight: '700' }}>쇼핑몰 답변</Text> · {question.answer}</Text> : null}
        </View>
      ))}
      {member ? (
        <Box title="상품 문의하기">
          <ErrorText text={error} />
          <Field label="내용 *" value={content} onChangeText={setContent} multiline maxLength={1000}
            placeholder="배송·주문 관련은 내 주문에서 문의해 주세요" />
          <View style={[local.inline, { marginBottom: 12 }]}>
            <Text style={styles.label}>비밀 문의 (나와 쇼핑몰만 봄)</Text>
            <Switch value={secret} onValueChange={setSecret} accessibilityLabel="비밀 문의" />
          </View>
          <Button title="문의 남기기" primary onPress={ask} disabled={content.trim() === ''} />
        </Box>
      ) : <Text style={[styles.muted, { marginTop: 12 }]}>로그인하면 문의를 남길 수 있어요.</Text>}
    </View>
  );
}

const local = StyleSheet.create({
  photo: { width: 400, maxWidth: '100%', aspectRatio: 1.2 },
  group: { marginTop: 16 },
  inline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  inlineStart: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  qty: { minWidth: 28, textAlign: 'center', fontSize: 16 },
  total: { marginTop: 16, paddingTop: 12, borderTopWidth: 1, borderColor: colors.line },
  tabs: { flexDirection: 'row', gap: 8, padding: 16, borderTopWidth: 8, borderColor: colors.soft },
  desc: { fontSize: 15, lineHeight: 24, color: '#374151' },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#f8fafc', borderRadius: 10, padding: 14, marginBottom: 8 },
  average: { fontSize: 30, fontWeight: '800' },
  item: { paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.soft },
  body: { fontSize: 15, lineHeight: 22, marginTop: 4, color: colors.text },
  reply: { backgroundColor: colors.paleBlue, borderRadius: 8, padding: 10, marginTop: 8, fontSize: 14, lineHeight: 20 },
  state: { fontSize: 12, fontWeight: '700', backgroundColor: '#fef3c7', color: '#92400e', paddingHorizontal: 6, borderRadius: 4, overflow: 'hidden' },
  stateDone: { backgroundColor: '#dcfce7', color: '#166534' },
});
