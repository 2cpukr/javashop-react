# javashop-react

[javashop](https://github.com/2cpukr/javashop) 쇼핑몰의 모바일 앱(React Native, Expo)입니다. 회원이 상품 보기, 장바구니, 주문·결제, 내 주문, 쿠폰, 후기·문의를 앱에서 씁니다. 관리는 웹(`/shop-admin`)에서만 합니다.

- 서버: javaboard + javashop. 앱은 javashop의 앱용 API(`/shop/api/v1`, `/api/v1/shop`)와 javaboard의 앱 로그인(`/api/v1/auth/login`)을 씁니다. 커뮤니티와 같은 계정이고, 가입은 웹에서 합니다.
- 휴대폰에는 로그인 토큰만 저장합니다(보안 저장소, `expo-secure-store`). 배송지·연락처는 서버에만 둡니다.

## 지금 상태

화면: 상품(분류·목록·별점), 상품 보기(옵션·추가 상품·설치·수량, 설명·후기·문의 탭, 문의 남기기), 장바구니(골라서 주문), 주문서(받는 분, 설치 희망일, 쿠폰, 카드·간편결제 또는 무통장 입금), 카드 결제(앱 안 웹뷰에서 토스페이먼츠 결제 창, 토스가 돌려준 결제 키를 서버가 승인), 내 주문(진행 단계), 주문 보기(배송 조회, 입금 안내, 주문 취소, 후기 쓰기·고치기, 상태 기록), 쿠폰(쿠폰함·쿠폰존 받기), 내 정보(내 문의, 로그아웃).

반품·교환 신청은 아직 웹 쇼핑몰의 내 주문에서 합니다.

## 사이트마다 바꿀 것

모두 `app.json` 한 곳에 있습니다.

- `expo.name`(앱 이름), `expo.icon`·`android.adaptiveIcon`(아이콘, `assets/`), `ios.bundleIdentifier`·`android.package`(패키지 ID, 예: `kr.example.shop`).
- `expo.extra.shopName`(앱 안의 쇼핑몰 이름), `expo.extra.serverUrl`(서버 주소). 개발 중에는 `http://`도 되지만(안드로이드 에뮬레이터에서 내 컴퓨터는 `http://10.0.2.2:8080`), 출시 빌드는 `https://` 주소가 아니면 앱이 켜지지 않습니다.

비밀값(토스 시크릿 키 등)은 앱에 두지 않습니다. 카드 결제는 서버의 쇼핑몰 설정에서 켜고, 앱은 서버가 알려 주는 클라이언트 키만 씁니다.

## 실행

```bash
npm install
npx expo start          # Expo Go나 개발 빌드로 열기
npm run typecheck       # 타입 검사
npm test                # 자동 테스트
```

카드 결제 창과 토스페이·카카오페이·카드사 앱으로 넘어갔다 돌아오는 것은 실제 휴대폰에서 토스 테스트 키로 확인합니다(웹 미리보기에서는 카드 결제를 열지 않습니다).

## 라이선스

Apache License 2.0([LICENSE](LICENSE)).
