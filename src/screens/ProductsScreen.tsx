import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Category, ProductCard, ReviewSummary, shop } from '../api/shop';
import { serverUrl } from '../config';
import { won } from '../format';
import { messageOf } from '../hooks';
import type { Stack } from '../navigation';
import { Chip, colors, Loading, Message, styles } from '../ui';

/** 상품: the categories as chips and the products two to a row, more as the list scrolls. */
export function ProductsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<Stack>>();
  const [categories, setCategories] = useState<Category[]>([]);
  const [category, setCategory] = useState<number | null>(null);
  const [items, setItems] = useState<ProductCard[] | null>(null);
  const [reviews, setReviews] = useState<Record<string, ReviewSummary>>({});
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { shop.categories().then(setCategories).catch(() => {}); }, []);

  const load = useCallback(async (from: number) => {
    try {
      const found = await shop.products(category, from);
      setItems(previous => (from === 1 || !previous ? found.items : [...previous, ...found.items]));
      setReviews(previous => (from === 1 ? found.reviews : { ...previous, ...found.reviews }));
      setPage(from);
      setHasNext(found.hasNext);
      setError(null);
    } catch (problem) {
      setError(messageOf(problem));
    }
  }, [category]);

  useEffect(() => { setItems(null); load(1); }, [load]);

  if (error && !items) {
    return <Message text={error} action={{ title: '다시 불러오기', onPress: () => load(1) }} />;
  }
  return (
    <View style={styles.screen}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={local.cats} contentContainerStyle={local.catsIn}>
        <Chip label="전체" on={category === null} onPress={() => setCategory(null)} />
        {categories.map(item => (
          <Chip key={item.id} label={item.name} on={category === item.id} onPress={() => setCategory(item.id)} />
        ))}
      </ScrollView>
      {!items ? <Loading /> : (
        <FlatList
          data={items}
          numColumns={2}
          keyExtractor={item => String(item.id)}
          columnWrapperStyle={{ gap: 12 }}
          contentContainerStyle={[styles.content, { gap: 16 }]}
          onEndReached={() => hasNext && load(page + 1)}
          onEndReachedThreshold={0.5}
          ListEmptyComponent={<Text style={styles.muted}>상품이 없어요.</Text>}
          renderItem={({ item }) => (
            <ProductTile item={item} review={reviews[String(item.id)]}
              onPress={() => navigation.navigate('Product', { id: item.id })} />
          )}
        />
      )}
    </View>
  );
}

function ProductTile({ item, review, onPress }: { item: ProductCard; review?: ReviewSummary; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={local.tile} accessibilityRole="button" accessibilityLabel={`${item.name} ${won(item.price)}`}>
      {item.photo
        ? <Image source={{ uri: serverUrl + item.photo }} style={[local.photo, styles.photo]} />
        : <View style={[local.photo, styles.photo]} />}
      <Text style={local.name} numberOfLines={2}>{item.name}</Text>
      <Text style={local.price}>{won(item.price)}</Text>
      {item.stock <= 0 ? <Text style={local.soldOut}>품절</Text> : review
        ? <Text style={local.review}>★ {review.average.toFixed(1)} ({review.count})</Text>
        : <Text style={local.noReview}>후기 없음</Text>}
    </Pressable>
  );
}

const local = StyleSheet.create({
  cats: { flexGrow: 0, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: colors.line },
  catsIn: { gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  tile: { flex: 1, maxWidth: '50%' },
  photo: { aspectRatio: 1.3, borderRadius: 10, width: '100%' },
  name: { marginTop: 8, fontSize: 15, color: colors.text },
  price: { fontWeight: '800', fontSize: 16, marginTop: 2, color: colors.text },
  review: { color: colors.star, fontSize: 13, marginTop: 2 },
  noReview: { color: colors.muted, fontSize: 13, marginTop: 2 },
  soldOut: { color: colors.red, fontSize: 13, marginTop: 2 },
});
