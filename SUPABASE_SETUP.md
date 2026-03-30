# Supabase 연결 가이드

## 1. 초기 테이블 생성

Supabase 대시보드에서 **SQL Editor**를 열고 다음 스크립트를 실행하세요:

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

-- created_at 업데이트 함수
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- guild_config 자동 업데이트 트리거
CREATE TRIGGER update_guild_config_updated_at BEFORE UPDATE ON guild_config
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

## 2. 서버별 설정 등록

각 Discord 서버마다 `guild_config`에 설정을 등록해야 합니다.

### 서버 ID와 채널 ID 구하기

1. **Discord 개발자 모드 활성화**
   - Discord 설정 → 고급 → 개발자 모드 ON

2. **서버 ID (Guild ID) 구하기**
   - 서버명 우클릭 → "서버 ID 복사"

3. **홍보 채널 ID 구하기**
   - 채널 우클릭 → "채널 ID 복사"
   - 이벤트 홍보 메시지를 게시할 채널

4. **비공개 채널 카테고리 ID 구하기**
   - 카테고리 우클릭 → "카테고리 ID 복사"
   - 비공개 채널이 생성될 카테고리

### Supabase에 설정 등록

Supabase SQL Editor에서:

```sql
INSERT INTO guild_config (guild_id, announcement_channel_id, private_channel_category_id)
VALUES (
  'YOUR_GUILD_ID',           -- 예: '1487708127213387816'
  'YOUR_CHANNEL_ID',         -- 홍보 메시지 채널
  'YOUR_CATEGORY_ID'         -- 비공개 채널 생성 카테고리
);

-- 예시:
-- INSERT INTO guild_config (guild_id, announcement_channel_id, private_channel_category_id)
-- VALUES ('1487708127213387816', '1487703575252701187', '1487703575252701185');
```

## 3. .env 파일 확인

프로젝트 루트의 `.env` 파일에 다음이 설정되어 있는지 확인하세요:

```env
DISCORD_TOKEN=your_token
DISCORD_CLIENT_ID=your_client_id
SUPABASE_URL=https://drqktagaryfphnqdznqv.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_key
```

## 4. 연결 테스트

### 슬래시 명령어 등록

```bash
pnpm run register-commands
```

성공 메시지:
```
[INFO] Registering slash commands...
[INFO] ✅ Commands registered
```

### 봇 실행

```bash
pnpm run dev
```

성공 메시지:
```
[INFO] ✅ Bot ready! Logged in as YourBot#1234
[INFO] ✅ Cleanup scheduler started
```

## 5. Discord에서 테스트

1. Discord 서버에서 `/event` 명령어 입력
2. Modal이 팝업되는지 확인
3. 이벤트 정보 입력 후 제출
4. 설정한 홍보 채널에 Embed 메시지 확인

## 문제 해결

### "Guild config not found" 에러
- `guild_config` 테이블에 해당 서버의 설정이 등록되어 있는지 확인
- INSERT 쿼리 다시 실행

### "Missing required env variable" 에러
- `.env` 파일의 모든 필수 변수가 설정되어 있는지 확인
- 파일을 저장하고 봇 재시작

### 채널이 생성되지 않음
- 봇이 카테고리에 대한 권한이 있는지 확인 (Manage Channels)
- 카테고리 ID가 올바른지 확인

### 홍보 메시지가 나타나지 않음
- 홍보 채널 ID가 올바른지 확인
- 봇이 채널에 메시지 전송 권한이 있는지 확인

## 주의사항

⚠️ **보안:**
- `.env` 파일은 절대 GitHub에 커밋하지 마세요
- SERVICE_ROLE_KEY가 노출되면 즉시 Supabase에서 재발급하세요

✅ **베스트 프랙티스:**
- 각 서버마다 별도의 `guild_config` 엔트리 등록
- 정기적으로 토큰 로테이션
- 로그에서 민감 정보는 자동으로 마스킹됩니다
