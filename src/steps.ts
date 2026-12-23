/** The steps of an order as the web shows them: 주문 → 입금 확인(카드: 결제) → 준비 → 배송·설치 → 완료. */
const ORDER = ['AWAITING_DEPOSIT', 'PAID', 'PREPARING', 'SHIPPING', 'DONE'];

export type Step = { label: string; done: boolean; current: boolean };

export function steps(status: string, card: boolean): Step[] {
  if (status === 'CANCELED') {
    return [];
  }
  const at = ORDER.indexOf(status);
  const labels = ['주문', card ? '결제' : '입금 확인', '준비', '배송·설치', '완료'];
  return labels.map((label, index) => ({ label, done: index < at || (index === at && status === 'DONE'), current: index === at }));
}
