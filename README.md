# AI Shopping Rehab Game - Airbnb Style

뇌졸중 환자의 인지기능, 시각탐색, 실행기능, 기억력 훈련을 위한 JavaScript 기반 웹 재활게임입니다.

## 이번 버전 특징

- Airbnb 스타일 기반의 흰 배경, 부드러운 카드, 둥근 버튼 UI
- Rausch 색상 `#ff385c`를 주요 CTA 색상으로 사용
- 검색바 형태의 시작 화면
- 손동작 인식 기능 제외
- 클릭 기반 물건 선택
- 드래그 앤 드롭 정리 과제
- localStorage 회기 기록 저장
- 이전 회기 결과 기반 자동 난이도 적용

## 실행 방법

```bash
python -m http.server 5500
```

브라우저에서 접속:

```txt
http://localhost:5500
```

## Vercel 배포 설정

- Framework Preset: Other
- Build Command: 비우기
- Output Directory: `.` 또는 비우기

## 파일 구성

```txt
index.html
style.css
app.js
data.js
aiDifficulty.js
report.js
README.md
```

## 주의

본 게임은 재활훈련 보조 도구이며, 의학적 진단 또는 표준화 평가를 대체하지 않습니다.


## 손동작 인식 기능

이 버전은 MediaPipe Gesture Recognizer를 사용하여 웹캠 기반 손동작 인식을 지원합니다.

사용 방법:

1. 오른쪽 아래의 `손동작 인식` 패널에서 `켜기`를 누릅니다.
2. 브라우저에서 카메라 권한을 허용합니다.
3. 물건 찾기 단계에서 검지 손가락을 목표 물건 카드 위에 올립니다.
4. 1초 동안 머무르면 자동으로 선택됩니다.
5. `Closed_Fist` 제스처가 인식되면 즉시 선택됩니다.

주의:

- Vercel 배포 주소처럼 HTTPS 환경에서 사용하는 것을 권장합니다.
- 로컬에서는 `http://localhost:5500`에서 테스트할 수 있습니다.
- 카메라 권한을 차단하면 손동작 인식이 작동하지 않습니다.


## 카메라 작동 확인 방법

오른쪽 아래 손동작 인식 패널에서 다음 상태를 확인합니다.

- `카메라 대기`: 아직 카메라가 꺼진 상태입니다.
- `카메라 켜짐`: 카메라 권한이 허용되고 영상이 실행 중입니다.
- `손 인식됨`: MediaPipe가 손을 인식한 상태입니다.

물건 찾기 단계에서 손가락 커서가 화면에 보이고, 물건 카드 위에 손을 1초 유지하면 자동 선택됩니다.
