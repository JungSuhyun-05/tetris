# NEON STACK — Browser Tetris

FastAPI로 정적 SPA와 상위 10개 하이스코어를 제공하는 브라우저 테트리스입니다. 프런트엔드는 빌드 단계 없이 HTML, CSS, ES modules만 사용합니다.

## 내 컴퓨터에서 실행

```bash
uv sync
uv run tetris
```

브라우저에서 http://127.0.0.1:8000 을 여세요. 서버는 `127.0.0.1`에만 바인딩되므로 같은 컴퓨터에서만 접속할 수 있습니다. `0.0.0.0` 주소로 공개 네트워크에 노출하지 않습니다.

개발용 실행도 로컬 전용입니다:

```bash
uv run uvicorn tetris.main:app --reload --host 127.0.0.1 --port 8000
```

테스트: `uv run pytest` 및 `node --test tests/game.test.mjs`

## 조작

- ← / → 이동, ↓ 소프트 드롭, Space 하드 드롭
- ↑ 또는 X 시계 회전, Z 반시계 회전
- C 또는 Shift 홀드 (블록 하나당 1회)
- P 일시정지, R 재시작
- 모바일에서는 화면 아래 터치 버튼 사용

## 기능

- 10열 × 20 표시 행과 2행 숨김 버퍼, 7-bag, 고스트, 3개 미리보기
- SRS 킥 테이블, 약 500ms 락 딜레이 및 최대 15회 락 리셋
- 줄 점수는 1/2/3/4줄 100/300/500/800 × 현재 레벨
- 10줄마다 레벨 상승, 속도는 레벨에 따라 증가
- 점수 API는 `data/scores.json`에 상위 10개를 저장
- 이름은 공백 제거 후 1~12자, 점수는 0 이상의 정수

## 구조

- `src/tetris/main.py`: FastAPI 앱, 점수 API, 로컬 전용 서버 실행 엔트리
- `src/tetris/static/`: HTML, CSS, ES modules
- `tests/`: API, 게임 로직 및 로컬 바인딩 테스트
