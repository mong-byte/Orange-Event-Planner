import { ChatInputCommandInteraction, ChannelType, PermissionFlagsBits } from 'discord.js';
import { createGuildConfig, getGuildConfig } from '../services/guildConfigService';
import { logger } from '../utils/logger';

export async function handleSetupCommand(interaction: ChatInputCommandInteraction) {
  try {
    // 관리자 권한 확인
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

    // 채널 타입 검증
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

    // 기존 설정 확인
    const existingConfig = await getGuildConfig(guildId);

    let result;
    if (existingConfig) {
      // 기존 설정 업데이트는 guildConfigService의 updateGuildConfig 사용
      // (아직 핸들러에서는 생성만 하도록)
      await interaction.reply({
        content: '⚠️ 이 서버는 이미 설정되어 있습니다. 설정을 변경하려면 관리자에게 문의하세요.',
        ephemeral: true,
      });
      return;
    }

    result = await createGuildConfig(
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
      content: `✅ 설정이 완료되었습니다!\n\n📢 **공지사항 채널**: <#${announcementChannel.id}>\n📁 **프라이빗 카테고리**: ${privateCategory.name}`,
      ephemeral: true,
    });

    logger.info(
      `Guild setup completed for ${interaction.guild?.name} (${guildId})`
    );
  } catch (error) {
    logger.error('Error handling setup command', error);
    await interaction.reply({
      content: '❌ 오류가 발생했습니다.',
      ephemeral: true,
    }).catch(() => {});
  }
}
