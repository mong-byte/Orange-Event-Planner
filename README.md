# Discord Event Planner Bot

Discord 서버에서 이벤트를 생성하고, 자동으로 비공개 소통 채널을 관리하는 봇입니다.

## 주요 기능

- 🎉 **이벤트 생성**: `/event` 명령어로 Modal 입력
- 👥 **자동 매칭**: 참가자 2명 이상 시 비공개 채널 자동 생성
- 🔐 **동적 권한 관리**: Join/Leave에 따라 채널 접근 권한 실시간 조정
- 🗑️ **자동 정리**: 이벤트 종료 2시간 후 채널 삭제
- 🌍 **멀티 서버**: 단일 봇으로 여러 서버 관리 가능
- 🛡️ **보안**: SERVICE_ROLE_KEY 사용, 민감정보 마스킹

## 기술 스택

- **Runtime**: Node.js v18+
- **언어**: TypeScript 5.0+
- **Discord**: discord.js v14
- **Database**: Supabase (PostgreSQL)
- **스케줄러**: node-cron v3.0+
- **패키지 매니저**: pnpm

## 시작하기

### 1. 환경 설정

```bash
# .env 파일 생성
cp .env.example .env

# 필수 환경 변수 설정
DISCORD_TOKEN=your_bot_token
DISCORD_CLIENT_ID=your_client_id
SUPABASE_URL=your_url
SUPABASE_SERVICE_ROLE_KEY=your_key
```

자세한 가이드는 [SETUP.md](./SETUP.md)를 참고하세요.

### 2. Supabase 연결

```bash
# Supabase에서 마이그레이션 SQL 실행
# 자세한 가이드는 SUPABASE_SETUP.md 참고
```

### 3. 슬래시 명령어 등록

```bash
pnpm run register-commands
```

### 4. 봇 실행

```bash
# 개발 모드
pnpm run dev

# 프로덕션 빌드
pnpm run build
pnpm start
```

## 프로젝트 구조

```
src/
├── types/              # 타입 정의
├── services/           # 비즈니스 로직
├── handlers/           # 이벤트 핸들러
├── commands/           # 슬래시 명령어
├── utils/              # 유틸리티
├── config/             # 설정
└── index.ts            # 엔트리포인트

migrations/             # DB 마이그레이션
```

## 명령어

### 사용자 명령어
- `/event`: 새 이벤트 생성

### 버튼
- **참가하기**: 이벤트에 참가
- **참가 취소**: 이벤트 참가 취소

## 데이터베이스 스키마

### events
```
id (UUID, PK)
creator_id (TEXT)
guild_id (TEXT)
title, description (TEXT)
event_date (TIMESTAMPTZ)
max_participants (INT)
status (RECRUITING | MATCHED | COMPLETED)
announcement_msg_id, private_channel_id (TEXT)
creator_left_at, deleted_at (TIMESTAMPTZ)
created_at (TIMESTAMPTZ)
```

### participants
```
id (UUID, PK)
event_id (UUID, FK)
user_id (TEXT)
joined_at (TIMESTAMPTZ)
UNIQUE(event_id, user_id)
```

### guild_config
```
guild_id (TEXT, PK)
announcement_channel_id (TEXT)
private_channel_category_id (TEXT)
created_at, updated_at (TIMESTAMPTZ)
```

## 아키텍처

### Phase 별 구현

- ✅ Phase 1: 프로젝트 초기 설정
- ✅ Phase 2: `/event` 명령어 및 Modal
- ✅ Phase 3: 홍보 메시지 및 버튼 인터랙션
- ✅ Phase 4: 자동 매칭 및 채널 생성
- ✅ Phase 5: 동적 권한 관리
- ✅ Phase 6: 생성자 Leave 처리
- ✅ Phase 7: 자동 정리 (Cleanup)
- ✅ Phase 8: 에러 핸들링 및 로깅

## 보안

- 📝 로컬: 환경 변수 관리
- 🗄️ 런타임: DB에서 서버별 설정 조회
- 🔒 SERVICE_ROLE_KEY: 관리자 권한 (서버사이드)
- 🛡️ 민감정보 마스킹: 로그에서 자동 마스킹
- 🔄 정기 토큰 로테이션 권장

## 배포

- 단일 봇 인스턴스로 여러 서버 지원
- 환경 변수: 배포 플랫폼에서 설정
- DB: Supabase 클라우드 (자동 확장)

## 문제 해결

- [SETUP.md](./SETUP.md) - 초기 설정 문제
- [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) - Supabase 연결 문제

## 라이선스

MIT

## 개발 가이드

### 빌드
```bash
pnpm run build
```

### 개발 서버
```bash
pnpm run dev
```

### 명령어 등록
```bash
pnpm run register-commands
```

## 기여

버그 리포트나 기능 요청은 이슈를 통해 제출해주세요.
