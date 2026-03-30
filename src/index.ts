import http from 'http';
import { Client, GatewayIntentBits, Events, Interaction } from 'discord.js';
import { config } from './config/env';
import { handleEventCommand } from './handlers/command';
import { handleEventModalSubmit } from './handlers/modal';
import { handleEventButton } from './handlers/button';
import { handleSetupCommand } from './handlers/setup';
import { handleSettingsCommand } from './handlers/settings';
import { handleGuildCreate } from './handlers/guildCreate';
import { startCleanupScheduler } from './services/cleanupService';
import { logger } from './utils/logger';

const healthPort = Number(process.env.PORT) || 8080;

const healthServer = http.createServer((req, res) => {
  if (req.method !== 'GET') {
    res.writeHead(405).end();
    return;
  }
  const path = req.url?.split('?')[0] ?? '/';
  if (path === '/' || path === '/health') {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('ok');
    return;
  }
  res.writeHead(404).end();
});

healthServer.listen(healthPort, () => {
  logger.info(`Health check listening on :${healthPort}`);
});

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers,
  ],
});

client.once(Events.ClientReady, (c) => {
  logger.info(`✅ Bot ready! Logged in as ${c.user.tag}`);
  startCleanupScheduler(c);
});

client.on(Events.GuildCreate, async (guild) => {
  try {
    await handleGuildCreate(guild);
  } catch (error) {
    logger.error('Error handling guild create', error);
  }
});

client.on(Events.InteractionCreate, async (interaction: Interaction) => {
  try {
    if (interaction.isChatInputCommand()) {
      if (interaction.commandName === 'event') {
        await handleEventCommand(interaction);
      } else if (interaction.commandName === 'setup') {
        await handleSetupCommand(interaction);
      } else if (interaction.commandName === 'settings') {
        await handleSettingsCommand(interaction);
      }
    } else if (interaction.isModalSubmit()) {
      if (interaction.customId === 'event_create_modal') {
        await handleEventModalSubmit(interaction);
      }
    } else if (interaction.isButton()) {
      if (interaction.customId.startsWith('event_')) {
        await handleEventButton(interaction);
      }
    }
  } catch (error) {
    logger.error('Error handling interaction', error);
    // 사용자에게 응답하지 않음 - 로그만 기록
  }
});

client.login(config.DISCORD_TOKEN);
