import {
  Guild,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
} from 'discord.js';
import { getGuildConfig } from '../services/guildConfigService';
import { logger } from '../utils/logger';

export async function handleGuildCreate(guild: Guild) {
  try {
    // 이미 설정되어 있는지 확인
    const existingConfig = await getGuildConfig(guild.id);

    if (existingConfig) {
      logger.info(`Bot joined guild ${guild.name} (${guild.id}) - already configured`);
      return;
    }

    // 오너에게 DM 전송 시도
    try {
      const owner = await guild.fetchOwner();

      const setupEmbed = new EmbedBuilder()
        .setColor('#5865F2')
        .setTitle('⚙️ 봇 초기 설정 필요')
        .setDescription(
          '봇이 정상적으로 작동하려면 초기 설정이 필요합니다.\n' +
          '아래 버튼을 클릭하거나 서버에서 `/setup` 명령어를 사용해주세요.'
        )
        .addFields(
          {
            name: '📋 필요한 설정 항목',
            value:
              '• 📢 공지사항 채널: 이벤트 공지가 전송될 채널\n' +
              '• 📁 프라이빗 카테고리: 이벤트별 프라이빗 채널이 생성될 카테고리',
          },
          {
            name: '❓ 도움말',
            value: '`/setup` 명령어를 사용하여 채널을 선택할 수 있습니다.',
          }
        )
        .setFooter({ text: 'Discord Event Planner Bot' })
        .setTimestamp();

      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setLabel('📖 설정 가이드')
          .setStyle(ButtonStyle.Link)
          .setURL('https://discord.com') // 나중에 가이드 URL로 변경
      );

      await owner.send({
        embeds: [setupEmbed],
        components: [row],
      });

      logger.info(
        `Setup guide sent to owner of ${guild.name} (${guild.id})`
      );
    } catch (dmError) {
      logger.warn(
        `Could not send DM to owner of ${guild.name} (${guild.id})`,
        dmError
      );
    }

    // 서버의 첫 번째 텍스트 채널에도 메시지 시도
    try {
      const textChannels = guild.channels.cache
        .filter(
          (ch) =>
            ch.type === ChannelType.GuildText || ch.type === ChannelType.GuildAnnouncement
        )
        .sort((a, b) => a.position - b.position);

      const firstChannel = textChannels.first();
      if (firstChannel && firstChannel.isSendable()) {
        const setupMessage =
          `👋 안녕하세요! 이 서버에 **Discord Event Planner Bot**이 추가되었습니다.\n\n` +
          `⚙️ **초기 설정 필요:**\n` +
          `\`/setup\` 명령어를 사용하여 아래 항목을 설정해주세요:\n` +
          `1. 📢 공지사항 채널\n` +
          `2. 📁 프라이빗 카테고리\n\n` +
          `자세한 사항은 서버 관리자에게 문의하세요.`;

        await firstChannel.send(setupMessage);

        logger.info(
          `Setup message sent to ${firstChannel.name} in ${guild.name}`
        );
      }
    } catch (channelError) {
      logger.warn(
        `Could not send setup message to ${guild.name} (${guild.id})`,
        channelError
      );
    }

    logger.info(`Bot joined new guild: ${guild.name} (${guild.id})`);
  } catch (error) {
    logger.error(`Error handling guild create event for ${guild.name}`, error);
  }
}
