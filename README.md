# letter-from-sea

바다에서 보내는 편지. 여덟 글자 메시지를 적어 링크로 보내면, 받는 사람이 바닷가를 걸어가 옆에 앉고 하늘에 편지가 써지는 픽셀 아트 영상 편지입니다.

**배포:** https://letter-from-sea.vercel.app

| 낮 — 비행기가 구름으로 쓰는 편지 | 밤 — 폭죽으로 쓰는 편지 |
|:---:|:---:|
| <img src="docs/screenshots/play-day.gif" width="260" alt="낮 영상 재생" /> | <img src="docs/screenshots/play-night.gif" width="260" alt="밤 영상 재생" /> |

> 위 GIF는 실제 재생 화면을 처음부터 끝까지 그대로 담은 것입니다(약 25초, 소리 없음).

## 사용 흐름

### 1. 편지 쓰기

<img src="docs/screenshots/write.gif" width="260" alt="편지 쓰기 화면 재생" />

- **메시지**: 두 줄, 한 줄에 네 글자씩 최대 8자. 네 글자를 넘기면 자동으로 둘째 줄로 넘어갑니다.
- **캐릭터 꾸미기**: `나`와 `동행자` 각각 성별, 머리색(4종), 머리길이, 윗옷, 바지 색, 닉네임(6자 이내)을 고릅니다.
- **모래에 새기기**를 누르면 공유 URL이 만들어지고, 복사하거나 바로 미리 볼 수 있습니다.
- 편지 내용과 캐릭터 설정은 전부 URL에 담깁니다. 별도 저장소 없이 링크만 있으면 재생됩니다.

| 입력 화면 | 공유 화면 |
|:---:|:---:|
| <img src="docs/screenshots/input.png" width="220" alt="편지 입력 화면" /> | <img src="docs/screenshots/share.png" width="220" alt="공유 URL 화면" /> |

### 2. 편지 받기 — 영상 재생 순서

링크를 열면 아래 다섯 장면이 차례로 재생됩니다. 첫 장면만 보는 사람이 직접 움직이고, 나머지는 자동으로 이어집니다.

| 1. 걷기 | 2. 앉기 | 3. 시선 이동 | 4. 하늘 편지 | 5. 엔딩 |
|:---:|:---:|:---:|:---:|:---:|
| <img src="docs/screenshots/day-walk-start.png" width="150" alt="걷기 장면" /> | <img src="docs/screenshots/day-sit.png" width="150" alt="앉기 장면" /> | <img src="docs/screenshots/day-pullback.png" width="150" alt="시선 이동 장면" /> | <img src="docs/screenshots/day-sky.png" width="150" alt="하늘 편지 장면" /> | <img src="docs/screenshots/day-ending.png" width="150" alt="엔딩 장면" /> |
| 누르는 동안 | 4초 | 3초 | 약 9초 | — |

1. **걷기** — 화면을 누르고 있으면(PC는 `W` 또는 `↑`) 돗자리에 앉아 있는 동행자에게 걸어갑니다. 손을 떼면 멈추고, 계속 누르면 4초쯤 걸려 도착합니다.
2. **앉기** — 도착하면 동행자 옆에 나란히 앉습니다.
3. **시선 이동** — 시선이 바다에서 하늘로 천천히 올라가며 하늘이 넓게 열립니다.
4. **하늘 편지** — 3초 동안 준비한 뒤 6초에 걸쳐 메시지가 하늘에 써집니다. 두 사람 위에는 닉네임이 표시됩니다.
5. **엔딩** — 완성된 편지가 하늘에 남고 `다시 보기`와 `편지 보내기` 버튼이 나타납니다.

### 낮과 밤

같은 편지도 여는 시간에 따라 다르게 재생됩니다.

- **낮(06시~19시)**: 비행기가 지나가며 구름 글씨로 메시지를 씁니다.
- **밤**: 폭죽이 올라가 터지면서 불꽃 글씨로 메시지가 나타납니다.
- 보는 사람 기기의 시각으로 자동 결정되고, 오른쪽 위 ☀️ / 🌙 버튼으로 바꿀 수 있습니다(바꾸면 처음부터 다시 재생).
- URL에 `time=day` 또는 `time=night`를 붙이면 고정됩니다.

| 폭죽이 올라감 | 터지며 글자가 나타남 | 완성 |
|:---:|:---:|:---:|
| <img src="docs/screenshots/night-sky-1.png" width="180" alt="밤: 폭죽 발사" /> | <img src="docs/screenshots/night-sky-2.png" width="180" alt="밤: 폭죽이 터짐" /> | <img src="docs/screenshots/night-sky-3.png" width="180" alt="밤: 완성된 불꽃 글씨" /> |

### 소리

왼쪽 위 🔇 버튼으로 켭니다(기본은 꺼짐). 걷는 구간과 하늘 편지 구간에 낮·밤 전용 효과음이 각각 재생됩니다.

## Tech Stack

- React 19 + TypeScript
- Vite
- React Router DOM
- Canvas 2D (125×271 논리 해상도를 확대해 그리는 픽셀 아트) + Web Audio API
- Vitest
- 조회 로그(선택): `VITE_SHEET_URL` 환경변수가 설정된 경우에만 전송

## Getting Started

```bash
yarn        # install dependencies
yarn dev    # start dev server
yarn test   # run unit tests
```
