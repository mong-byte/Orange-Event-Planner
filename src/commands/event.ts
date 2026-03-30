import { SlashCommandBuilder } from 'discord.js';

export const eventCommand = new SlashCommandBuilder()
  .setName('event')
  .setDescription('새로운 이벤트를 생성합니다');
