# AGENTS.md — javashop-react 작업 규칙

javashop 쇼핑몰의 React Native 앱입니다. 서버는 javaboard(코어) + javashop(쇼핑몰)입니다.

**기본 규칙은 javaboard의 문서를 따릅니다**: javaboard `AGENTS.md`(원칙·개인정보·보안·테스트 다섯 분류·문서)와 javashop `AGENTS.md`. 여기에는 이 앱에서 다른 점만 둡니다.

## javashop-react에서 다른 점
- **앱은 회원 기능만** 둡니다. 관리자 화면·관리 버튼은 넣지 않습니다(관리는 웹 `/shop-admin`).
- 서버는 javashop의 앱용 API와 javaboard 앱 로그인만 씁니다. 필요한 API가 없으면 javashop(또는 javaboard)에 먼저 더합니다.
- 화면 모양을 바꾸거나 새 화면을 만들 때는 먼저 시안(캡처)을 보여 주고 승인을 받습니다.
- 사이트마다 다른 값(앱 이름·서버 주소·아이콘)은 설정 파일 한 곳에. 비밀값은 저장소에 두지 않습니다. 출시 빌드는 https 서버 주소만.
- 모으는 개인정보는 주문에 꼭 필요한 것만(배송지·연락처), 기기에는 로그인 토큰 외에 저장하지 않습니다.

## 무엇을 어디에
- 사이트마다 다른 값: `app.json`(이름·아이콘·패키지 ID, `extra.shopName`·`extra.serverUrl`). 코드에서는 `src/config.ts`로만 읽습니다.
- 서버 호출: `src/api/`(`client.ts` 로그인 토큰·다시 받기·오류, `shop.ts` 쇼핑몰 API). 화면: `src/screens/`, 공통 부품: `src/ui.tsx`.
- 확인: `npm run typecheck`, `npm test`(`__tests__/`). CI는 `.github/workflows/tests.yml`.
