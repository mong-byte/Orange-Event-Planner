# Discord Event Planner

Discord 서버에서 이벤트를 만들고, 공지 임베드로 모집하며, 참가자가 일정 인원 이상이면 **프라이빗 텍스트 채널**을 자동 생성하는 봇입니다. 데이터는 **Supabase(PostgreSQL)** 에 저장합니다.

## 요구 사항

- Node.js (프로젝트는 TypeScript 5.x 기준)
- Discord 봇 토큰·애플리케이션 ID
- Supabase 프로젝트(URL, Service Role 키)

## 빠른 시작

### 1. 의존성 설치

```bash
pnpm install
# 또는 npm install / yarn
```

### 2. 환경 변수

`.env.example`을 복사해 `.env`를 만들고 값을 채웁니다.

| 변수 | 설명 |
|------|------|
| `DISCORD_TOKEN` | 봇 토큰 |
| `DISCORD_CLIENT_ID` | 애플리케이션(클라이언트) ID — 슬래시 커맨드 등록에 사용 |
| `SUPABASE_URL` | Supabase 프로젝트 URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Service Role 키(서버 전용, 외부 유출 금지) |

서버별 **공지 채널**·**프라이빗 카테고리** ID는 환경 변수가 아니라 DB의 `guild_config` 테이블에 저장됩니다.

### 3. 데이터베이스

Supabase에 `events`, `participants`, `guild_config` 테이블이 필요합니다. 스키마·RLS·트리거 등은 **[SUPABASE_SETUP.md](./SUPABASE_SETUP.md)** 를 따릅니다.

### 4. 슬래시 커맨드 등록

코드·환경을 반영한 뒤 **한 번**(또는 커맨드 정의가 바뀔 때마다) 실행합니다.

```bash
pnpm run register-commands
```

글로벌 커맨드이므로 Discord에 반영까지 수 분 걸릴 수 있습니다.

### 5. 실행

개발(파일 변경 시 재시작):

```bash
pnpm run dev
```

빌드 후 운영:

```bash
pnpm run build
pnpm start
```

## Discord 설정

### 인텐트

봇이 사용하는 인텐트는 다음과 같습니다(`src/index.ts`).

- `Guilds`
- `GuildMessages`
- `GuildMembers`

Developer Portal에서 위 인텐트를 켜 두어야 합니다.

### 권한(권장)

이벤트 공지 전송, 임베드·버튼, 카테고리 하위에 비공개 채널 생성·권한 덮어쓰기 등을 위해 다음이 필요합니다.

- 채널 보기·메시지 보내기·임베드 링크·메시지 기록 읽기(공지 채널)
- 채널 관리 또는 적절한 관리 권한(프라이빗 채널 생성)
- 슬래시 커맨드 사용

실제로는 **관리자** 권한을 주는 경우가 많지만, 최소 권한만 쓰려면 서버 정책에 맞게 조정하면 됩니다.

## 기능 개요

### 서버 최초 설정 (`/setup`)

- **서버 관리자**만 사용 가능합니다.
- **공지사항 채널**(텍스트)과 **프라이빗 채널이 만들어질 카테고리**를 지정합니다.
- **서버당 최초 1회만** 핸들러에서 허용합니다. 이미 설정이 있으면 “관리자에게 문의” 안내만 합니다. (코드상 `updateGuildConfig`는 있으나 `/setup` 재실행으로는 갱신하지 않음.)

봇이 서버에 새로 들어오면 오너 DM·첫 텍스트 채널 등으로 `/setup` 안내를 시도합니다.

### 이벤트 생성 (`/event`)

모달에서 다음을 입력합니다.

- 제목, 설명(선택)
- 날짜 `YYYY-MM-DD`, 시간 `HH:mm` (**KST, Asia/Seoul**)
- 최대 인원(숫자, **2 이상**)

생성자는 자동으로 참가자로 등록됩니다. 설정된 공지 채널에 임베드와 **참가하기 / 참가 취소** 버튼이 올라갑니다.

### 참가·매칭·프라이빗 채널

- 참가자가 **2명 이상**이 되면, 설정된 카테고리 아래에 비공개 텍스트 채널을 만들고 참가자에게 보기·채팅 권한을 부여합니다.
- 이후 추가 참가자는 기존 프라이빗 채널에 권한만 부여합니다.
- **최대 인원**에 도달하면 상태를 `MATCHED`로 갱신합니다.

### 참가 취소·생성자 이탈

- 나가면 임베드가 갱신되고, 프라이빗 채널이 있으면 해당 유저 권한을 제거합니다.
- **생성자가 참가 취소**하면 `creator_left_at`이 기록되고, **1시간 내 재참가하지 않으면** 이벤트가 취소 처리됩니다.
- 참가자가 **0명**이 되고 프라이빗 채널이 있으면 채널을 삭제합니다.

### 정리 스케줄러

`node-cron`으로 **매 1분**마다 동작합니다. **이벤트 시각이 현재보다 2시간 이전**이고, 아직 완료 처리되지 않은 이벤트에 대해 프라이빗 채널 삭제·DB에 `COMPLETED`·`deleted_at` 반영을 수행합니다.

## 프로젝트 구조(요약)

| 경로 | 역할 |
|------|------|
| `src/index.ts` | 클라이언트, 이벤트 라우팅 |
| `src/commands/` | 슬래시 커맨드 정의(`event`, `setup`) |
| `src/handlers/` | 커맨드·모달·버튼·길드 입장 처리 |
| `src/services/` | 이벤트·참가자·길드 설정·채널·정리 스케줄 |
| `src/utils/` | 임베드, 날짜(KST), 로거 |
| `scripts/register-commands.ts` | REST로 글로벌 커맨드 등록 |

## 관련 문서

- [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) — DB 스키마·RLS·연동
- [SETUP.md](./SETUP.md) — (있는 경우) 추가 설정 메모

## 라이선스

`package.json`의 `license` 필드를 참고하세요.
