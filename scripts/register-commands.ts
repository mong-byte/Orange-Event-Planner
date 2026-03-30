import { REST, Routes } from 'discord.js';
import { config } from '../src/config/env';
import { eventCommand } from '../src/commands/event';
import { setupCommand } from '../src/commands/setup';
import { logger } from '../src/utils/logger';

const rest = new REST({ version: '10' }).setToken(config.DISCORD_TOKEN);

(async () => {
  try {
    logger.info('Registering slash commands...');
    await rest.put(
      Routes.applicationCommands(config.DISCORD_CLIENT_ID),
      { body: [eventCommand.toJSON(), setupCommand.toJSON()] }
    );
    logger.info('✅ Commands registered');
  } catch (error) {
    logger.error('Failed to register commands', error);
    process.exit(1);
  }
})();
