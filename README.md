# EXIF LOG

사진 폴더를 브라우저에 넣으면 EXIF를 읽어 촬영 습관(카메라, 렌즈, 화각, 조리개, 셔터, ISO, 시간대)을 집계하고, 1080×1920 스토리 카드로 저장합니다.

사진은 서버로 전송되지 않습니다. 모든 분석은 브라우저(Web Worker) 안에서만 이루어집니다. QR/공유 링크에는 카드에 보이는 집계 숫자만 URL 해시(`#c=`)로 담기며, 해시는 서버로 전송되지 않습니다.

사이트 방문 통계는 Vercel Web Analytics로 쿠키 없이 집계합니다(페이지 경로, 유입 경로, 기기 종류, 국가). 사진, EXIF 값, 공유 링크의 `#c=` 데이터는 포함되지 않습니다. 보내기 전에 URL의 해시와 쿼리를 지웁니다(`src/lib/analytics.ts`).

## 실행

```bash
npm install
npm run dev      # 개발 서버
npm test         # 단위 테스트 (Vitest)
npm run build    # 타입 체크 + 프로덕션 빌드 (dist/)
npm run preview  # 빌드 결과 확인
```

## Vercel 배포

1. 저장소를 Vercel에 Import합니다. Framework Preset은 Vite, Build Command `npm run build`, Output `dist` (기본값).
2. (선택) 환경 변수 `VITE_PUBLIC_URL`에 공개 주소를 넣습니다. 예: `https://exif-log.vercel.app/`
   QR 링크의 기준 주소가 됩니다. 비워 두면 현재 접속 주소를 씁니다. 로컬에서 QR을 찍으면 `localhost`가 들어가므로 휴대폰에서 열리지 않습니다. 배포 주소에서 사용하세요.

## 지원 형식과 한계

- JPG · HEIC · TIFF · NEF · ARW · CR2 · DNG: exifr로 읽습니다.
- CR3, RAF: exifr이 직접 읽지 못해 자체 파서로 메타데이터 블록만 꺼냅니다. **합성 데이터로만 검증했고 실제 카메라 파일로는 아직 검증하지 않았습니다.** 값이 비거나 스킵되면 이슈로 알려 주세요.
- 같은 폴더의 RAW+JPG처럼 파일명·촬영 시각·기종이 같으면 1컷으로 셉니다. 촬영 시각이 없는 파일은 합치지 않습니다.
- 휴대폰 브라우저는 폴더 선택이 제한될 수 있습니다. PC에서 분석하고 QR로 카드를 받는 흐름을 권장합니다.
- 카드의 [인스타에 공유]는 파일 공유(Web Share API)를 지원하는 브라우저에서만 보입니다. 그 외에는 [이미지 저장]을 쓰세요.

## 구조

- `src/worker/` EXIF 읽기 (50개 단위 청크, 취소 지원), CR3/RAF 파서
- `src/lib/` 정규화, RAW+JPG 병합, 필터·집계, 공유 링크, 카드 PNG 내보내기
- `src/hooks/` 파서 상태(reducer)와 워커 연결
- `src/components/` 시작 화면, 진행률, 대시보드, 차트, 스토리 카드, QR, 모바일 카드 화면
- `docs/` 설계 문서, 구현 계획, 목업
