import { createClient } from '@supabase/supabase-js';
import { config } from '@/config/env';

// SERVICE_ROLE_KEY를 사용하여 관리자 권한으로 Supabase 클라이언트 생성
// 이를 통해 RLS(Row Level Security) 정책을 우회하고 모든 데이터에 접근 가능
export const supabase = createClient(
  config.SUPABASE_URL,
  config.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      persistSession: false, // 세션 유지 불필요 (서버사이드)
    },
  }
);
