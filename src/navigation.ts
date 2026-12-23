import type { NativeStackScreenProps } from '@react-navigation/native-stack';

export type Stack = {
  Tabs: undefined;
  Product: { id: number };
  OrderForm: { lines: number[] };
  Pay: { orderId: number };
  Order: { id: number; placed?: boolean };
  Login: undefined;
  MyQuestions: undefined;
};

export type ScreenProps<Name extends keyof Stack> = NativeStackScreenProps<Stack, Name>;
