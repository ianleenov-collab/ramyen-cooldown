# 라면 식히기

뜨거운 걸 못 먹는 형님이 동생들 앞에서 라면을 먹는 도트 웹게임. 패럴렉스 해커톤 출품작.

https://ramyen-cooldown.vercel.app/

휴대폰과 PC 브라우저에서 설치 없이 실행.

## 규칙

- 한 그릇에 5입, 입마다 동생이 온도를 시킴
- 8점이면 합격
- 81°C 이상은 앗 뜨거, 2번이면 실패
- 앗 뜨거 없이 12점이면 최상
- 먹기 전에는 온도가 안 보임. 김이 많이 나면 뜨거움

| 먹은 온도 | 뜨겁게 | 식혀서 |
|---|---|---|
| 73~80°C | 3점 | 0점 |
| 65~72°C | 1점 | 1점 |
| 55~64°C | 0점 | 3점 |
| 54°C 이하 | 0점 | 0점 |

## 조작

| | 휴대폰, 마우스 | 키보드 |
|---|---|---|
| 면 말기 | 냄비 누르기 | ↓ |
| 면 풀기 | 화면 누르기 | ↓ |
| 식히기 | 후 버튼 | Space |
| 먹기 | 위로 끌기 | Enter |

## 화면

| | |
|---|---|
| ![시작](docs/01_start.jpg) | ![면 풀기](docs/02_hold.jpg) |
| ![판정](docs/03_card.jpg) | ![결과](docs/04_result.jpg) |

## 출처

- 글꼴: [Galmuri](https://galmuri.quiple.dev), [Pretendard](https://cactus.tistory.com/306) (SIL Open Font License 1.1)
- 그림과 소리: 코드로 제작
- 제작 도구: Claude Code, Codex, Gemini
