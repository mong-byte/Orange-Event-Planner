import {
  Client,
  ChannelType,
  PermissionFlagsBits,
  TextChannel,
  EmbedBuilder,
  Guild,
} from 'discord.js';
import { updateEventChannelId, updateEventStatus } from '@/services/eventService';
import { getGuildConfig } from '@/services/guildConfigService';
import { formatKST } from '@/utils/dateParser';
import { Participant } from '@/types/participant';
import { Event } from '@/types/event';
import { logger } from '@/utils/logger';

export async function handleMatching(
  client: Client,
  event: Event,
  participants: Participant[]
): Promise<void> {
  try {
    const guild = await client.guilds.fetch(event.guild_id);

    if (!guild) {
      logger.warn(`Could not find guild ${event.guild_id} for event ${event.id}`);
      return;
    }

    // 길드 설정에서 카테고리 ID 가져오기
    const guildConfig = await getGuildConfig(event.guild_id);
    if (!guildConfig) {
      logger.warn(`Guild config not found for guild ${event.guild_id}`);
      return;
    }

    // 비공개 채널 생성
    const channel = await guild.channels.create({
      name: `event-${event.title.toLowerCase().replace(/\s+/g, '-').substring(0, 32)}`,
      type: ChannelType.GuildText,
      parent: guildConfig.private_channel_category_id,
      permissionOverwrites: [
        {
          id: guild.roles.everyone.id,
          deny: [PermissionFlagsBits.ViewChannel],
        },
        ...participants.map((p) => ({
          id: p.user_id,
          allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages],
        })),
      ],
    });

    // DB 업데이트
    await updateEventChannelId(event.id, channel.id);

    // 인원이 가득 찬 경우 MATCHED 상태로 변경
    if (participants.length >= event.max_participants) {
      await updateEventStatus(event.id, 'MATCHED');
    }

    // 환영 메시지
    const welcomeEmbed = new EmbedBuilder()
      .setTitle(`🎉 ${event.title}`)
      .setDescription(
        `이벤트 참가자들을 위한 비공개 채널입니다!\n\n` +
        `**일시:** ${formatKST(new Date(event.event_date))}\n` +
        `**참가자:** ${participants.map((p) => `<@${p.user_id}>`).join(', ')}`
      )
      .setColor(0x57f287);

    await channel.send({ embeds: [welcomeEmbed] });

    logger.info(`Private channel created for event ${event.id}: ${channel.id}`);
  } catch (error) {
    logger.error('Error handling matching', error);
  }
}

export async function grantChannelAccess(
  client: Client,
  channelId: string,
  userId: string
): Promise<void> {
  try {
    const channel = (await client.channels.fetch(channelId)) as TextChannel;
    await channel.permissionOverwrites.create(userId, {
      ViewChannel: true,
      SendMessages: true,
    });
    logger.info(`Granted access to channel ${channelId} for user ${userId}`);
  } catch (error) {
    logger.error('Error granting channel access', error);
  }
}

export async function revokeChannelAccess(
  client: Client,
  channelId: string,
  userId: string
): Promise<void> {
  try {
    const channel = (await client.channels.fetch(channelId)) as TextChannel;
    await channel.permissionOverwrites.delete(userId);
    logger.info(`Revoked access to channel ${channelId} for user ${userId}`);
  } catch (error) {
    logger.error('Error revoking channel access', error);
  }
}

export async function deletePrivateChannel(
  client: Client,
  channelId: string
): Promise<void> {
  try {
    const channel = await client.channels.fetch(channelId);
    if (channel) {
      await channel.delete();
      logger.info(`Deleted channel ${channelId}`);
    }
  } catch (error) {
    logger.error('Failed to delete channel', error);
  }
}
