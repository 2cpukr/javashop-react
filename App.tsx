import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer, useNavigation } from '@react-navigation/native';
import { createNativeStackNavigator, NativeStackNavigationProp } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { Pressable, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './src/auth';
import { shopName } from './src/config';
import type { Stack } from './src/navigation';
import { CartScreen } from './src/screens/CartScreen';
import { CouponsScreen } from './src/screens/CouponsScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { MeScreen } from './src/screens/MeScreen';
import { MyQuestionsScreen } from './src/screens/MyQuestionsScreen';
import { OrderFormScreen } from './src/screens/OrderFormScreen';
import { OrderScreen } from './src/screens/OrderScreen';
import { OrdersScreen } from './src/screens/OrdersScreen';
import { PayScreen } from './src/screens/PayScreen';
import { ProductScreen } from './src/screens/ProductScreen';
import { ProductsScreen } from './src/screens/ProductsScreen';
import { colors, Loading } from './src/ui';

const RootStack = createNativeStackNavigator<Stack>();
const Tab = createBottomTabNavigator();

function icon(symbol: string) {
  return ({ color }: { color: string }) => <Text style={{ fontSize: 20, color }}>{symbol}</Text>;
}

function CartButton() {
  const navigation = useNavigation<NativeStackNavigationProp<Stack>>();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="장바구니" hitSlop={10} style={{ paddingHorizontal: 16 }}
      onPress={() => navigation.navigate('Tabs', { screen: 'Cart' } as never)}>
      <Text style={{ fontSize: 20 }}>🛒</Text>
    </Pressable>
  );
}

function Tabs() {
  return (
    <Tab.Navigator screenOptions={{ tabBarActiveTintColor: colors.blue, headerTitleStyle: { fontWeight: '700' } }}>
      <Tab.Screen name="Home" component={ProductsScreen}
        options={{ title: '상품', headerTitle: shopName, headerTitleStyle: { color: colors.blue, fontWeight: '800' }, tabBarIcon: icon('⌂'), headerRight: CartButton }} />
      <Tab.Screen name="Cart" component={CartScreen} options={{ title: '장바구니', tabBarIcon: icon('🛒') }} />
      <Tab.Screen name="Orders" component={OrdersScreen} options={{ title: '내 주문', tabBarIcon: icon('📦') }} />
      <Tab.Screen name="Coupons" component={CouponsScreen} options={{ title: '쿠폰', tabBarIcon: icon('🎟') }} />
      <Tab.Screen name="Me" component={MeScreen} options={{ title: '내 정보', tabBarIcon: icon('☺') }} />
    </Tab.Navigator>
  );
}

function Root() {
  const { ready } = useAuth();
  if (!ready) {
    return <Loading />;
  }
  return (
    <NavigationContainer>
      <RootStack.Navigator screenOptions={{ headerBackTitle: '뒤로' }}>
        <RootStack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
        <RootStack.Screen name="Product" component={ProductScreen} options={{ title: '상품', headerRight: CartButton }} />
        <RootStack.Screen name="OrderForm" component={OrderFormScreen} options={{ title: '주문서' }} />
        <RootStack.Screen name="Pay" component={PayScreen} options={{ title: '결제' }} />
        <RootStack.Screen name="Order" component={OrderScreen} options={{ title: '주문' }} />
        <RootStack.Screen name="MyQuestions" component={MyQuestionsScreen} options={{ title: '내 문의' }} />
        <RootStack.Screen name="Login" component={LoginScreen} options={{ title: '로그인', presentation: 'modal' }} />
      </RootStack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <Root />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
