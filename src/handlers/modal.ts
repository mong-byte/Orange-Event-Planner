import { ModalSubmitInteraction } from 'discord.js';
import { parseEventDate } from '../utils/dateParser';
import { createEvent } from '../services/eventService';
import { addParticipant } from '../services/participantService';
import { sendAnnouncementEmbed } from '../utils/embedBuilder';
import { updateEventMessageId } from '../services/eventService';
import { logger } from '../utils/logger';

export async function handleEventModalSubmit(
  interaction: ModalSubmitInteraction
): Promise<void> {
  try {
    const title = interaction.fields.getTextInputValue('event_title');
    const description = interaction.fields.getTextInputValue(
      'event_description'
    );
    const datePart = interaction.fields.getTextInputValue('event_date').trim();
    const timePart = interaction.fields.getTextInputValue('event_time').trim();
    const maxStr = interaction.fields.getTextInputValue('event_max_participants');

    const dateStr = `${datePart} ${timePart}`;
    const eventDate = parseEventDate(dateStr);
    if (!eventDate) {
      await interaction.reply({
        content:
          '❌ 날짜 또는 시간 형식이 올바르지 않습니다. 날짜: YYYY-MM-DD, 시간: HH:mm (KST)',
        ephemeral: true,
      });
      return;
    }

    const maxParticipants = parseInt(maxStr, 10);
    if (isNaN(maxParticipants) || maxParticipants < 2) {
      await interaction.reply({
        content: '❌ 최대 인원은 2명 이상이어야 합니다.',
        ephemeral: true,
      });
      return;
    }

    // DB 저장
    if (!interaction.guildId) {
      await interaction.reply({
        content: '❌ 이 명령어는 서버에서만 사용 가능합니다.',
        ephemeral: true,
      });
      return;
    }

    const event = await createEvent({
      creatorId: interaction.user.id,
      guildId: interaction.guildId,
      title,
      description: description || undefined,
      eventDate,
      maxParticipants,
    });

    // 생성자 자동 참가
    await addParticipant(event.id, interaction.user.id);

    // 홍보 메시지 게시
    const message = await sendAnnouncementEmbed(interaction.client, event);

    // announcement_msg_id 업데이트
    await updateEventMessageId(event.id, message.id);

    await interaction.reply({
      content: `✅ 이벤트가 생성되었습니다! <#${message.channelId}>`,
      ephemeral: true,
    });

    logger.info(`Event created: ${event.id} by ${interaction.user.id}`);
  } catch (error) {
    logger.error('Error handling modal submission', error);

    const userMessage =
      error instanceof Error && error.message.includes('Supabase')
        ? '❌ 데이터베이스 오류가 발생했습니다. 잠시 후 다시 시도해주세요.'
        : '❌ 오류가 발생했습니다. 잠시 후 다시 시도해주세요.';

    if (interaction.replied || interaction.deferred) {
      await interaction.followUp({
        content: userMessage,
        ephemeral: true,
      });
    } else {
      await interaction.reply({
        content: userMessage,
        ephemeral: true,
      });
    }
  }
}
