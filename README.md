# 꿈빛파티시엘 베이킹 챗봇 - 배포 방법

1. https://console.anthropic.com 에서 API 키 발급 (월 사용 한도도 설정해 두기)
2. Render / Railway 같은 서비스에 이 폴더를 올리기 (GitHub 업로드 후 연결)
   - Start command: `node server.js`
   - 환경변수 `ANTHROPIC_API_KEY` = 발급한 키 (코드에 직접 적지 말 것)
   - 선택: `PER_MIN`(IP당 분당 횟수, 기본 8), `DAILY_CAP`(하루 전체 상한, 기본 1500)
3. 발급된 주소(https://….onrender.com)를 팝업 참가자에게 QR로 공유

로컬 테스트: `ANTHROPIC_API_KEY=키 node server.js` → http://localhost:3000
