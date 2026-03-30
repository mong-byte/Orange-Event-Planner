import { supabase } from '../config/supabase';
import { logger } from '../utils/logger';

export interface GuildConfig {
  guild_id: string;
  announcement_channel_id: string;
  private_channel_category_id: string;
  created_at: string;
  updated_at: string;
}

// 메모리 캐시 (성능 최적화)
const configCache = new Map<string, GuildConfig>();
const CACHE_TTL = 5 * 60 * 1000; // 5분
const cacheTTL = new Map<string, number>();

export async function getGuildConfig(guildId: string): Promise<GuildConfig | null> {
  try {
    // 캐시 확인
    const cachedConfig = configCache.get(guildId);
    const cacheTime = cacheTTL.get(guildId);

    if (cachedConfig && cacheTime && Date.now() - cacheTime < CACHE_TTL) {
      logger.info(`Guild config cached for ${guildId}`);
      return cachedConfig;
    }

    // DB에서 조회
    const { data, error } = await supabase
      .from('guild_config')
      .select('*')
      .eq('guild_id', guildId)
      .single();

    if (error) {
      logger.error(`Failed to fetch guild config for ${guildId}`, error);
      return null;
    }

    // 캐시에 저장
    configCache.set(guildId, data as GuildConfig);
    cacheTTL.set(guildId, Date.now());

    logger.info(`Guild config loaded for ${guildId}`);
    return data as GuildConfig;
  } catch (error) {
    logger.error('Error fetching guild config', error);
    return null;
  }
}

export async function createGuildConfig(
  guildId: string,
  announcementChannelId: string,
  privateCategoryId: string
): Promise<GuildConfig | null> {
  try {
    const { data, error } = await supabase
      .from('guild_config')
      .insert([
        {
          guild_id: guildId,
          announcement_channel_id: announcementChannelId,
          private_channel_category_id: privateCategoryId,
        },
      ])
      .select()
      .single();

    if (error) throw error;

    // 캐시에 저장
    configCache.set(guildId, data as GuildConfig);
    cacheTTL.set(guildId, Date.now());

    logger.info(`Guild config created for ${guildId}`);
    return data as GuildConfig;
  } catch (error) {
    logger.error('Error creating guild config', error);
    return null;
  }
}

export async function updateGuildConfig(
  guildId: string,
  announcementChannelId?: string,
  privateCategoryId?: string
): Promise<GuildConfig | null> {
  try {
    const updates: any = {};
    if (announcementChannelId) updates.announcement_channel_id = announcementChannelId;
    if (privateCategoryId) updates.private_channel_category_id = privateCategoryId;

    if (Object.keys(updates).length === 0) return null;

    const { data, error } = await supabase
      .from('guild_config')
      .update(updates)
      .eq('guild_id', guildId)
      .select()
      .single();

    if (error) throw error;

    // 캐시 업데이트
    configCache.set(guildId, data as GuildConfig);
    cacheTTL.set(guildId, Date.now());

    logger.info(`Guild config updated for ${guildId}`);
    return data as GuildConfig;
  } catch (error) {
    logger.error('Error updating guild config', error);
    return null;
  }
}

export function clearGuildConfigCache(guildId: string): void {
  configCache.delete(guildId);
  cacheTTL.delete(guildId);
  logger.info(`Guild config cache cleared for ${guildId}`);
}

export function clearAllConfigCache(): void {
  configCache.clear();
  cacheTTL.clear();
  logger.info('All guild config cache cleared');
}
