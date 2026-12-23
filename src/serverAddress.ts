/** The server address from app.json: http or https while developing, https only in a release build. */
export function checkedServer(url: string, development: boolean): string {
  const trimmed = url.trim().replace(/\/+$/, '');
  if (!/^https?:\/\//.test(trimmed)) {
    throw new Error('app.json의 extra.serverUrl에 서버 주소(http:// 또는 https://)를 넣어 주세요.');
  }
  if (!development && !trimmed.startsWith('https://')) {
    throw new Error('출시 빌드는 https 서버 주소만 씁니다(app.json의 extra.serverUrl).');
  }
  return trimmed;
}
