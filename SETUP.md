# Discord Event Planner Bot - Setup Guide

## 보안 주의사항 ⚠️

이 프로젝트는 Discord Bot Token과 Supabase API Key 같은 민감한 정보를 다룹니다.

### 필수 보안 조치

1. **`.env` 파일은 절대 커밋하지 마세요**
   - `.gitignore`에 `.env`가 이미 추가되어 있습니다
   - `git status`로 `.env`가 무시되는지 확인하세요

2. **토큰이 노출되면 즉시 재발급하세요**
   - Discord Developer Portal에서 새 토큰 생성
   - Supabase 대시보드에서 새 API Key 생성

3. **로그 확인**
   - 민감한 정보는 자동으로 마스킹됩니다 (`****`)
   - 에러 메시지에 민감정보가 포함되지 않습니다

4. **정기적인 토큰 로테이션**
   - 매 분기마다 새 토큰으로 교체 권장
   - 구 토큰은 삭제

## 설치 단계

### 1. Discord Bot 토큰 발급

1. https://discord.com/developers/applications 접속
2. "New Application" 클릭 → 이름 입력 → "Create"
3. "Bot" 탭 → "Add Bot"
4. TOKEN 복사 (나중에 다시 볼 수 없으니 저장)
5. "OAuth2" → "URL Generator"
   - Scopes: `bot`
   - Permissions: `Manage Channels`, `Send Messages`, `Read Message History`
6. 생성된 URL로 봇을 서버에 초대

### 2. Discord Server 설정

1. 홍보 메시지를 게시할 채널 ID 구하기
   - Discord 개발자 모드 활성화 (사용자 설정 → 고급 → 개발자 모드)
   - 채널 우클릭 → "ID 복사"

2. 비공개 채널을 생성할 카테고리 ID 구하기
   - 카테고리 우클릭 → "ID 복사"

### 3. Supabase 설정

1. https://supabase.com 접속 → 프로젝트 생성
2. SQL Editor에서 다음 스크립트 실행:

```sql
-- events 테이블
CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  creator_id TEXT NOT NULL,
  guild_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  event_date TIMESTAMPTZ NOT NULL,
  max_participants INT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('RECRUITING', 'MATCHED', 'COMPLETED')),
  announcement_msg_id TEXT,
  private_channel_id TEXT,
  creator_left_at TIMESTAMPTZ,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- guild_id 인덱스 추가
CREATE INDEX idx_events_guild_id ON events(guild_id);

-- participants 테이블
CREATE TABLE participants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(event_id, user_id)
);

-- guild_config 테이블 (서버별 설정)
CREATE TABLE guild_config (
  guild_id TEXT PRIMARY KEY,
  announcement_channel_id TEXT NOT NULL,
  private_channel_category_id TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_guild_config_guild_id ON guild_config(guild_id);
```

3. Project Settings → API에서:
   - URL 복사 (SUPABASE_URL)
   - **Service Role Key 복사** (SUPABASE_SERVICE_ROLE_KEY)
     - ⚠️ 주의: Service Role Key는 관리자 권한을 가집니다. 절대 공개하지 마세요!
     - 이 봇은 서버사이드에서 실행되므로 Service Role Key 사용이 안전합니다.

4. **guild_config 테이블 생성** (중요!)
   - 위 마이그레이션 스크립트 실행: `migrations/002_create_guild_config.sql`
   - 이 테이블에 각 서버의 채널 설정을 저장합니다

### 4. .env 파일 생성

```bash
# 프로젝트 루트에 .env 파일 생성
cp .env.example .env
```

그 후 `.env` 파일에 다음 정보 입력:

```env
# Discord (로컬 환경 변수)
DISCORD_TOKEN=your_bot_token_here
DISCORD_CLIENT_ID=your_client_id_here

# Supabase (로컬 환경 변수)
SUPABASE_URL=your_supabase_url_here
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here

# Note: 채널 설정(ANNOUNCEMENT_CHANNEL_ID, PRIVATE_CHANNEL_CATEGORY_ID)은
#      guild_config 테이블에 저장되며, DB에서 런타임에 로드됩니다.
```

⚠️ **보안 주의**: SERVICE_ROLE_KEY는 매우 중요한 정보입니다!
- 절대 GitHub에 커밋하지 마세요 (.gitignore에 .env가 설정되어 있습니다)
- 이 키가 노출되면 즉시 Supabase에서 재발급하세요

## 서버별 설정 등록

각 서버마다 guild_config 테이블에 설정을 등록해야 합니다:

```sql
INSERT INTO guild_config (guild_id, announcement_channel_id, private_channel_category_id)
VALUES (
  'YOUR_GUILD_ID',
  'YOUR_ANNOUNCEMENT_CHANNEL_ID',
  'YOUR_PRIVATE_CATEGORY_ID'
);
```

**여러 서버 지원:**
- 각 서버마다 다른 guild_id로 설정 등록
- 단일 봇 인스턴스로 모든 서버 관리
- 런타임에 설정 변경 가능

### 5. 슬래시 명령어 등록

```bash
pnpm run register-commands
```

### 6. 봇 실행

```bash
pnpm run dev
```

## 배포 시 주의사항

- 환경 변수는 `.env` 파일에서 관리하세요
- 서버에 배포할 때는 환경 변수를 안전하게 설정하세요
- 로그에서 토큰이 노출되지 않는지 확인하세요
- 정기적으로 토큰을 로테이션하세요

## 문제 해결

### "Missing required env variable" 에러
- `.env` 파일이 프로젝트 루트에 있는지 확인
- 모든 필수 환경 변수가 설정되었는지 확인

### 슬래시 명령어가 나타나지 않음
- `pnpm run register-commands` 다시 실행
- 봇의 권한 확인 (Manage Channels, Send Messages)
- 봇을 다시 초대

### 채널이 생성되지 않음
- PRIVATE_CHANNEL_CATEGORY_ID가 올바른지 확인
- 봇에 카테고리에 대한 권한이 있는지 확인
