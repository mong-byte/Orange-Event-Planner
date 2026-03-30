import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';

export const settingsCommand = new SlashCommandBuilder()
  .setName('settings')
  .setDescription('기존 봇 설정 변경: 공지사항 채널과 프라이빗 카테고리를 다시 지정합니다')
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
  .addChannelOption((option) =>
    option
      .setName('announcement_channel')
      .setDescription('이벤트 공지사항을 전송할 채널')
      .setRequired(true)
  )
  .addChannelOption((option) =>
    option
      .setName('private_category')
      .setDescription('프라이빗 채널이 생성될 카테고리')
      .setRequired(true)
  );
