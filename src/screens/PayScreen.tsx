import { useEffect, useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import { WebView, WebViewNavigation } from 'react-native-webview';
import { PayStart, shop } from '../api/shop';
import { serverUrl } from '../config';
import { won } from '../format';
import { messageOf } from '../hooks';
import type { ScreenProps } from '../navigation';
import { PAY_RETURN, payPage, returned } from '../payPage';
import { Box, Button, ErrorText, Loading, Message, styles } from '../ui';

/**
 * 카드 결제: 토스페이먼츠' window in the app's web view. When Toss sends the member back, the app sends the payment
 * key to the shop to be approved and shows the order. Payment apps (토스페이, 카카오페이, card apps) open outside.
 */
export function PayScreen({ route, navigation }: ScreenProps<'Pay'>) {
  const { orderId } = route.params;
  const [start, setStart] = useState<PayStart | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    shop.payStart(orderId).then(setStart).catch(problem => setError(messageOf(problem)));
  }, [orderId]);

  useEffect(() => {
    if (start) {
      navigation.setOptions({ title: `${won(start.amount)} 결제` });
    }
  }, [start, navigation]);

  async function confirm(url: string) {
    const values = returned(url);
    setConfirming(true);
    try {
      await shop.payConfirm(orderId, values.paymentKey, values.orderId, Number(values.amount));
      navigation.replace('Order', { id: orderId, placed: true });
    } catch (problem) {
      setConfirming(false);
      setStart(null);
      setError(messageOf(problem));
    }
  }

  function intercept(request: WebViewNavigation): boolean {
    const url = request.url;
    if (url.startsWith(serverUrl + PAY_RETURN.success)) {
      confirm(url);
      return false;
    }
    if (url.startsWith(serverUrl + PAY_RETURN.fail)) {
      const values = returned(url);
      setStart(null);
      setError(values.code === 'PAY_PROCESS_CANCELED' || values.code === 'USER_CANCEL'
        ? '결제를 취소했어요.' : values.message || '결제를 끝내지 못했어요.');
      return false;
    }
    if (/^(https?|about|blob|data):/i.test(url)) {
      return true;
    }
    // A payment app (intent:, kakaotalk:, ispmobile: …): open it, or its store page when it is not installed.
    Linking.openURL(url).catch(() => setError('결제 앱을 열지 못했어요. 앱을 설치했는지 확인해 주세요.'));
    return false;
  }

  if (Platform.OS === 'web') {
    return <Message text="카드 결제는 휴대폰 앱에서 해요." />;
  }
  if (confirming) {
    return <Loading />;
  }
  if (error) {
    return (
      <View style={[styles.screen, styles.content]}>
        <ErrorText text={error} />
        <Box>
          <Button title="다시 결제하기" primary onPress={() => {
            setError(null);
            shop.payStart(orderId).then(setStart).catch(problem => setError(messageOf(problem)));
          }} />
          <View style={{ height: 10 }} />
          <Button title="주문 보기" onPress={() => navigation.replace('Order', { id: orderId })} />
        </Box>
      </View>
    );
  }
  if (!start) {
    return <Loading />;
  }
  return (
    <WebView
      source={{ html: payPage(start, serverUrl), baseUrl: serverUrl }}
      originWhitelist={['*']}
      onShouldStartLoadWithRequest={intercept}
      setSupportMultipleWindows={false}
      javaScriptEnabled
      style={{ flex: 1 }}
    />
  );
}
