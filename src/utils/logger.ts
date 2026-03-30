function maskSensitiveData(data: any): any {
  if (!data) return data;

  if (typeof data === 'string') {
    // 토큰, API 키처럼 보이는 긴 문자열 마스킹 (30자 이상)
    if (data.length > 30) {
      return `${data.substring(0, 4)}****${data.substring(data.length - 4)}`;
    }
  }

  if (typeof data === 'object') {
    // 에러 객체인 경우 메시지만 추출
    if (data instanceof Error) {
      return {
        name: data.name,
        message: maskSensitiveData(data.message),
      };
    }

    // 일반 객체인 경우 민감 키 제거
    const masked = { ...data };
    const sensitiveKeys = [
      'token',
      'key',
      'secret',
      'password',
      'apiKey',
      'DISCORD_TOKEN',
      'SUPABASE_ANON_KEY',
    ];
    for (const key of sensitiveKeys) {
      if (key in masked) {
        masked[key] = '****';
      }
    }
    return masked;
  }

  return data;
}

export const logger = {
  info: (message: string, ...args: any[]) => {
    const maskedArgs = args.map(maskSensitiveData);
    console.log(`[INFO] ${message}`, ...maskedArgs);
  },
  error: (message: string, error?: any) => {
    const maskedError = maskSensitiveData(error);
    console.error(`[ERROR] ${message}`, maskedError);
  },
  warn: (message: string, ...args: any[]) => {
    const maskedArgs = args.map(maskSensitiveData);
    console.warn(`[WARN] ${message}`, ...maskedArgs);
  },
};
