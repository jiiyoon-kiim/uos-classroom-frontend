# 서울시립대 강의실 찾기 · 프론트
Node.js 24와 npm을 설치하고 이 폴더에서 실행합니다. 백엔드는 별도 저장소에서 먼저 8080 포트로 실행합니다.

```sh
npm ci
npm run dev -- --mode demo
```

브라우저에서 http://localhost:5173 을 엽니다. 재현 조건은 미래관, 2026-12-07입니다. 09~10시 0실, 11~12시 3실, 13~14시 6실입니다. 실제 DB를 쓰는 경우 demo 옵션을 빼고 실행합니다.

`npm run build` 결과는 dist 폴더입니다. 운영 서버에서는 같은 도메인의 /api 경로를 백엔드로 전달합니다. 다른 도메인을 쓰면 빌드 전에 VITE_API_BASE_URL을 백엔드의 /api 주소로 설정하고 백엔드에서 프론트 출처를 허용합니다.

ESP32 스케치와 배선 안내는 firmware 폴더에 있습니다. USB 연결은 발표 PC의 Chrome 또는 Edge에서 localhost 또는 HTTPS로 접속합니다.
