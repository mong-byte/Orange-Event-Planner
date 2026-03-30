import cron from 'node-cron';
import { Client } from 'discord.js';
import { supabase } from '@/config/supabase';
import { deletePrivateChannel } from '@/services/channelService';
import { logger } from '@/utils/logger';

export function startCleanupScheduler(client: Client): void {
  // 매 1분마다 체크
  cron.schedule('* * * * *', async () => {
    try {
      const now = new Date();
      const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);

      // 종료된 이벤트 찾기
      const { data: events, error } = await supabase
        .from('events')
        .select('*')
        .lt('event_date', twoHoursAgo.toISOString())
        .is('deleted_at', null)
        .neq('status', 'COMPLETED');

      if (error) {
        logger.error('Error fetching events for cleanup', error);
        return;
      }

      if (!events || events.length === 0) return;

      for (const event of events) {
        logger.info(`Cleaning up event: ${event.id}`);

        // 채널 삭제
        if (event.private_channel_id) {
          await deletePrivateChannel(client, event.private_channel_id);
        }

        // DB 업데이트
        const { error: updateError } = await supabase
          .from('events')
          .update({
            status: 'COMPLETED',
            deleted_at: new Date().toISOString(),
          })
          .eq('id', event.id);

        if (updateError) {
          logger.error(`Error updating event ${event.id}`, updateError);
        }
      }
    } catch (error) {
      logger.error('Error in cleanup scheduler', error);
    }
  });

  logger.info('✅ Cleanup scheduler started');
}
