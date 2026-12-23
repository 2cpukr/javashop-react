import type { PayStart } from './api/shop';

/** Where 토스페이먼츠 sends the member back; the app catches these before they load. */
export const PAY_RETURN = { success: '/shop/pay/app/success', fail: '/shop/pay/app/fail' };

/**
 * The page the app's web view shows to pay: 토스페이먼츠' script draws its widget (a 결제위젯 key) or opens its card
 * window (an API key), as the web's pay page does.
 */
export function payPage(start: PayStart, origin: string): string {
  const data = JSON.stringify({
    clientKey: start.clientKey, widget: start.widget, orderId: start.orderId, orderName: start.orderName,
    amount: start.amount, successUrl: origin + PAY_RETURN.success, failUrl: origin + PAY_RETURN.fail,
  }).replace(/</g, '\\u003c');
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>body{font-family:sans-serif;margin:0;padding:16px;color:#111827}
button{width:100%;min-height:52px;border:0;border-radius:10px;background:#2e66d0;color:#fff;font-size:17px;font-weight:700}
button:disabled{opacity:.5}#error{color:#b91c1c}</style>
<script src="${start.script}"></script></head><body>
<div id="methods"></div><div id="agreement"></div>
<p id="error" hidden></p>
<button id="pay" disabled>결제하기</button>
<script>
(function () {
  var data = ${data};
  var button = document.getElementById('pay');
  var error = document.getElementById('error');
  var amount = { currency: 'KRW', value: data.amount };
  var request = { orderId: data.orderId, orderName: data.orderName, successUrl: data.successUrl, failUrl: data.failUrl };
  function show(text) { error.textContent = text; error.hidden = false; }
  function failed(reason) {
    if (reason && (reason.code === 'USER_CANCEL' || reason.code === 'PAY_PROCESS_CANCELED')) return;
    show((reason && reason.message) || '결제를 끝내지 못했어요. 다시 해 주세요.');
  }
  if (!window.TossPayments) { show('결제 창을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'); return; }
  var toss = window.TossPayments(data.clientKey);
  var customerKey = window.TossPayments.ANONYMOUS;
  if (data.widget) {
    var widgets = toss.widgets({ customerKey: customerKey });
    widgets.setAmount(amount).then(function () {
      return Promise.all([
        widgets.renderPaymentMethods({ selector: '#methods', variantKey: 'DEFAULT' }),
        widgets.renderAgreement({ selector: '#agreement', variantKey: 'AGREEMENT' })
      ]);
    }).then(function () {
      button.disabled = false;
      button.onclick = function () { widgets.requestPayment(request).catch(failed); };
    }).catch(failed);
  } else {
    var payment = toss.payment({ customerKey: customerKey });
    button.disabled = false;
    button.onclick = function () {
      payment.requestPayment(Object.assign({ method: 'CARD', amount: amount }, request)).catch(failed);
    };
  }
})();
</script></body></html>`;
}

/** The query of a return address: Toss's payment key, order number and amount, or its error. */
export function returned(url: string): Record<string, string> {
  const query = url.includes('?') ? url.slice(url.indexOf('?') + 1).split('#')[0] : '';
  const values: Record<string, string> = {};
  for (const pair of query.split('&')) {
    if (!pair) continue;
    const [key, value = ''] = pair.split('=');
    values[decodeURIComponent(key)] = decodeURIComponent(value.replace(/\+/g, ' '));
  }
  return values;
}
