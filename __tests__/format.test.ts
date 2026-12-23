import { describe, expect, it } from '@jest/globals';
import { checkedServer } from '../src/serverAddress';
import { day, plainText, stars, won } from '../src/format';
import { payPage, returned } from '../src/payPage';
import { steps } from '../src/steps';

describe('format', () => {
  it('writes won with commas', () => {
    expect(won(1290000)).toBe('1,290,000원');
    expect(won(0)).toBe('0원');
    expect(won(-10000)).toBe('-10,000원');
  });

  it('rounds the average to whole stars', () => {
    expect(stars(4.5)).toBe('★★★★★');
    expect(stars(4.4)).toBe('★★★★☆');
    expect(stars(0)).toBe('☆☆☆☆☆');
  });

  it('reads the editor description as text', () => {
    expect(plainText('<p>조용한 &amp; 빠른</p><p>1U<br>서버</p>')).toBe('조용한 & 빠른\n1U\n서버');
  });

  it('writes a day', () => {
    expect(day('2026-12-23T03:00:00Z')).toMatch(/^2026-12-2[34]$/);
  });
});

describe('server address', () => {
  it('takes http while developing but only https in a release build', () => {
    expect(checkedServer('http://10.0.2.2:8080/', true)).toBe('http://10.0.2.2:8080');
    expect(() => checkedServer('http://shop.example.com', false)).toThrow('https');
    expect(checkedServer('https://shop.example.com', false)).toBe('https://shop.example.com');
    expect(() => checkedServer('', true)).toThrow();
  });
});

describe('order steps', () => {
  it('follows the web: 결제 for a card order, none when canceled', () => {
    expect(steps('PREPARING', true).map(step => step.label)).toEqual(['주문', '결제', '준비', '배송·설치', '완료']);
    expect(steps('PREPARING', false).filter(step => step.done).map(step => step.label)).toEqual(['주문', '입금 확인']);
    expect(steps('PREPARING', false).find(step => step.current)?.label).toBe('준비');
    expect(steps('DONE', false).every(step => step.done)).toBe(true);
    expect(steps('CANCELED', false)).toEqual([]);
  });
});

describe('card payment page', () => {
  const start = {
    script: 'https://js.tosspayments.com/v2/standard', clientKey: 'test_ck_abc', widget: false,
    orderId: 'shop-1-abc', orderName: '서버 </script>', amount: 1000, payBy: '2026-12-23T10:00:00Z',
  };

  it('returns to the shop address and keeps the data inside its script', () => {
    const page = payPage(start, 'https://shop.example.com');
    expect(page).toContain('"successUrl":"https://shop.example.com/shop/pay/app/success"');
    expect(page).toContain('서버 \\u003c/script>');
    expect(page.match(/<\/script>/g)?.length).toBe(2);
  });

  it('reads what Toss sends back', () => {
    expect(returned('https://shop.example.com/shop/pay/app/success?paymentKey=pk_1&orderId=shop-1-abc&amount=1000'))
      .toEqual({ paymentKey: 'pk_1', orderId: 'shop-1-abc', amount: '1000' });
    expect(returned('https://x/shop/pay/app/fail?code=PAY_PROCESS_CANCELED&message=%EC%B7%A8%EC%86%8C')).toEqual({
      code: 'PAY_PROCESS_CANCELED', message: '취소',
    });
  });
});
