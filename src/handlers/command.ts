import {
  ChatInputCommandInteraction,
  ModalBuilder,
  TextInputStyle,
  LabelBuilder,
} from 'discord.js';
import { logger } from '../utils/logger';

export async function handleEventCommand(
  interaction: ChatInputCommandInteraction
): Promise<void> {
  try {
    const modal = new ModalBuilder()
      .setCustomId('event_create_modal')
      .setTitle('이벤트 생성')
      .setLabelComponents(
        new LabelBuilder()
          .setLabel('이벤트 제목')
          .setTextInputComponent((ti) =>
            ti
              .setCustomId('event_title')
              .setStyle(TextInputStyle.Short)
              .setRequired(true)
              .setMaxLength(100)
          ),
        new LabelBuilder()
          .setLabel('이벤트 설명')
          .setTextInputComponent((ti) =>
            ti
              .setCustomId('event_description')
              .setStyle(TextInputStyle.Paragraph)
              .setRequired(false)
              .setMaxLength(500)
          ),
        new LabelBuilder()
          .setLabel('날짜 (YYYY-MM-DD)')
          .setTextInputComponent((ti) =>
            ti
              .setCustomId('event_date')
              .setStyle(TextInputStyle.Short)
              .setPlaceholder('예: 2026-04-01')
              .setRequired(true)
          ),
        new LabelBuilder()
          .setLabel('시간 (HH:mm, KST)')
          .setTextInputComponent((ti) =>
            ti
              .setCustomId('event_time')
              .setStyle(TextInputStyle.Short)
              .setPlaceholder('예: 19:00')
              .setRequired(true)
          ),
        new LabelBuilder()
          .setLabel('최대 인원')
          .setTextInputComponent((ti) =>
            ti
              .setCustomId('event_max_participants')
              .setStyle(TextInputStyle.Short)
              .setPlaceholder('예: 5')
              .setRequired(true)
          )
      );

    await interaction.showModal(modal);
  } catch (error) {
    logger.error('Error handling event command', error);
    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply({
        content: '❌ 오류가 발생했습니다.',
        ephemeral: true,
      });
    }
  }
}
