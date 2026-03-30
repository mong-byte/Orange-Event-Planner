import {
  Client,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  TextChannel,
} from 'discord.js';
import { formatKST } from '@/utils/dateParser';
import { getParticipants } from '@/services/participantService';
import { getGuildConfig } from '@/services/guildConfigService';
import { Event } from '@/types/event';
import { logger } from '@/utils/logger';

export async function sendAnnouncementEmbed(
  client: Client,
  event: Event
): Promise<ReturnType<TextChannel['send']>> {
  // 길드 설정에서 채널 ID 가져오기
  const guildConfig = await getGuildConfig(event.guild_id);
  if (!guildConfig) {
    throw new Error(`Guild config not found for guild ${event.guild_id}`);
  }

  const channel = (await client.channels.fetch(
    guildConfig.announcement_channel_id
  )) as TextChannel;

  const participants = await getParticipants(event.id);
  const participantList =
    participants.length > 0
      ? participants.map((p) => `<@${p.user_id}>`).join(', ')
      : '아직 참가자가 없습니다.';

  const embed = new EmbedBuilder()
    .setTitle(`📅 ${event.title}`)
    .setDescription(event.description || '설명 없음')
    .addFields(
      {
        name: '일시',
        value: formatKST(new Date(event.event_date)),
        inline: true,
      },
      {
        name: '인원',
        value: `${participants.length}/${event.max_participants}`,
        inline: true,
      },
      { name: '참가자', value: participantList }
    )
    .setColor(0x5865f2)
    .setFooter({ text: `이벤트 ID: ${event.id}` });

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`event_join_${event.id}`)
      .setLabel('참가하기')
      .setStyle(ButtonStyle.Success)
      .setDisabled(participants.length >= event.max_participants),
    new ButtonBuilder()
      .setCustomId(`event_leave_${event.id}`)
      .setLabel('참가 취소')
      .setStyle(ButtonStyle.Danger)
  );

  return channel.send({ embeds: [embed], components: [row] });
}

export async function updateAnnouncementEmbed(
  client: Client,
  event: Event,
  messageId: string
): Promise<void> {
  // 길드 설정에서 채널 ID 가져오기
  const guildConfig = await getGuildConfig(event.guild_id);
  if (!guildConfig) {
    throw new Error(`Guild config not found for guild ${event.guild_id}`);
  }

  const channel = (await client.channels.fetch(
    guildConfig.announcement_channel_id
  )) as TextChannel;
  const message = await channel.messages.fetch(messageId);

  const participants = await getParticipants(event.id);
  const participantList =
    participants.length > 0
      ? participants.map((p) => `<@${p.user_id}>`).join(', ')
      : '아직 참가자가 없습니다.';

  const embed = EmbedBuilder.from(message.embeds[0])
    .setFields(
      {
        name: '일시',
        value: formatKST(new Date(event.event_date)),
        inline: true,
      },
      {
        name: '인원',
        value: `${participants.length}/${event.max_participants}`,
        inline: true,
      },
      { name: '참가자', value: participantList }
    );

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`event_join_${event.id}`)
      .setLabel('참가하기')
      .setStyle(ButtonStyle.Success)
      .setDisabled(participants.length >= event.max_participants),
    new ButtonBuilder()
      .setCustomId(`event_leave_${event.id}`)
      .setLabel('참가 취소')
      .setStyle(ButtonStyle.Danger)
  );

  await message.edit({ embeds: [embed], components: [row] });
}
