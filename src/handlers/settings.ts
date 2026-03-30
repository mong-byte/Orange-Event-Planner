import { ChatInputCommandInteraction, ChannelType, PermissionFlagsBits } from 'discord.js';
import { getGuildConfig, updateGuildConfig } from '../services/guildConfigService';
import { logger } from '../utils/logger';

export async function handleSettingsCommand(interaction: ChatInputCommandInteraction) {
  try {
    if (!interaction.memberPermissions) {
      await interaction.reply({
        content: '❌ 권한을 확인할 수 없습니다.',
        ephemeral: true,
      });
      return;
    }

    if (!interaction.memberPermissions.has(PermissionFlagsBits.Administrator)) {
      await interaction.reply({
        content: '❌ 이 명령어는 서버 관리자만 사용할 수 있습니다.',
        ephemeral: true,
      });
      return;
    }

    const announcementChannel = interaction.options.getChannel('announcement_channel', true);
    const privateCategory = interaction.options.getChannel('private_category', true);

    if (announcementChannel.type !== ChannelType.GuildText) {
      await interaction.reply({
        content: '❌ 공지사항 채널은 텍스트 채널이어야 합니다.',
        ephemeral: true,
      });
      return;
    }

    if (privateCategory.type !== ChannelType.GuildCategory) {
      await interaction.reply({
        content: '❌ 프라이빗 카테고리는 카테고리여야 합니다.',
        ephemeral: true,
      });
      return;
    }

    const guildId = interaction.guildId!;

    const existingConfig = await getGuildConfig(guildId);
    if (!existingConfig) {
      await interaction.reply({
        content: '❌ 아직 설정이 없습니다. 먼저 `/setup`으로 초기 설정을 완료해주세요.',
        ephemeral: true,
      });
      return;
    }

    const result = await updateGuildConfig(
      guildId,
      announcementChannel.id,
      privateCategory.id
    );

    if (!result) {
      await interaction.reply({
        content: '❌ 설정 저장 중 오류가 발생했습니다. 다시 시도해주세요.',
        ephemeral: true,
      });
      return;
    }

    await interaction.reply({
      content:
        `✅ 설정이 변경되었습니다.\n\n` +
        `📢 **공지사항 채널**: <#${announcementChannel.id}>\n` +
        `📁 **프라이빗 카테고리**: ${privateCategory.name}`,
      ephemeral: true,
    });

    logger.info(`Guild settings updated for ${interaction.guild?.name} (${guildId})`);
  } catch (error) {
    logger.error('Error handling settings command', error);
    await interaction
      .reply({
        content: '❌ 오류가 발생했습니다.',
        ephemeral: true,
      })
      .catch(() => {});
  }
}
