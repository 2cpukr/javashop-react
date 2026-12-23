import { ScrollView, Text, View } from 'react-native';
import { shop } from '../api/shop';
import { day } from '../format';
import { useLoad } from '../hooks';
import type { ScreenProps } from '../navigation';
import { Box, Loading, Message, styles } from '../ui';

/** 내 문의: the member's product questions and the shop's answers. */
export function MyQuestionsScreen({ navigation }: ScreenProps<'MyQuestions'>) {
  const { data, error, reload } = useLoad(() => shop.myQuestions());
  if (error && !data) {
    return <Message text={error} action={{ title: '다시 불러오기', onPress: reload }} />;
  }
  if (!data) {
    return <Loading />;
  }
  if (data.items.length === 0) {
    return <Message text="남긴 문의가 없어요. 상품 화면의 문의에서 남길 수 있어요." />;
  }
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {data.items.map(question => (
        <Box key={question.id}>
          <Text style={styles.muted} onPress={() => navigation.navigate('Product', { id: question.productId })}>
            {question.answered ? '답변 완료' : '답변 대기'} · {question.productName ?? '상품'} · {question.secret ? '🔒 ' : ''}{day(question.createdAt)}
          </Text>
          <Text style={{ fontSize: 15, marginTop: 4 }}>{question.content}</Text>
          {question.answer ? (
            <View style={{ backgroundColor: '#eef4ff', borderRadius: 8, padding: 10, marginTop: 8 }}>
              <Text><Text style={{ fontWeight: '700' }}>쇼핑몰 답변</Text> · {question.answer}</Text>
            </View>
          ) : null}
        </Box>
      ))}
    </ScrollView>
  );
}
