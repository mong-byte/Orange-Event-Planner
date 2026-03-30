import { ButtonInteraction } from 'discord.js';
import { getEvent, handleCreatorLeave, clearCreatorLeaveTimer } from '../services/eventService';
import {
  addParticipant,
  removeParticipant,
  getParticipants,
  isParticipant,
} from '../services/participantService';
import { updateAnnouncementEmbed } from '../utils/embedBuilder';
import {
  handleMatching,
  grantChannelAccess,
  revokeChannelAccess,
  deletePrivateChannel,
} from '../services/channelService';
import { logger } from '../utils/logger';

export async function handleEventButton(
  interaction: ButtonInteraction
): Promise<void> {
  try {
    const parts = interaction.customId.split('_');
    const action = parts[1];
    const eventId = parts[2];

    const event = await getEvent(eventId);
    if (!event) {
      await interaction.reply({
        content: '❌ 이벤트를 찾을 수 없습니다.',
        ephemeral: true,
      });
      return;
    }

    if (action === 'join') {
      await handleJoin(interaction, event);
    } else if (action === 'leave') {
      await handleLeave(interaction, event);
    }
  } catch (error) {
    logger.error('Error handling button interaction', error);

    const userMessage =
      error instanceof Error && error.message.includes('Supabase')
        ? '❌ 데이터베이스 오류가 발생했습니다. 잠시 후 다시 시도해주세요.'
        : '❌ 오류가 발생했습니다. 잠시 후 다시 시도해주세요.';

    if (interaction.replied || interaction.deferred) {
      await interaction.followUp({
        content: userMessage,
        ephemeral: true,
      });
    } else {
      await interaction.reply({
        content: userMessage,
        ephemeral: true,
      });
    }
  }
}

async function handleJoin(
  interaction: ButtonInteraction,
  event: any
): Promise<void> {
  const participants = await getParticipants(event.id);

  // 중복 참가 방지
  if (await isParticipant(event.id, interaction.user.id)) {
    await interaction.reply({
      content: '이미 참가한 이벤트입니다.',
      ephemeral: true,
    });
    return;
  }

  // 최대 인원 체크
  if (participants.length >= event.max_participants) {
    await interaction.reply({
      content: '❌ 인원이 가득 찼습니다.',
      ephemeral: true,
    });
    return;
  }

  // 참가자 추가
  await addParticipant(event.id, interaction.user.id);

  // 임베드 업데이트
  await updateAnnouncementEmbed(
    interaction.client,
    event,
    event.announcement_msg_id
  );

  // 매칭 체크 (2명 이상)
  const updatedParticipants = await getParticipants(event.id);
  const updatedEvent = await getEvent(event.id);
  if (!updatedEvent) {
    logger.error(`Event not found: ${event.id}`);
    return;
  }

  if (updatedParticipants.length >= 2 && !updatedEvent.private_channel_id) {
    await handleMatching(interaction.client, updatedEvent, updatedParticipants);
  } else if (updatedEvent.private_channel_id && updatedParticipants.length < updatedEvent.max_participants) {
    // 기존 채널에 권한 부여
    await grantChannelAccess(
      interaction.client,
      updatedEvent.private_channel_id,
      interaction.user.id
    );
  }

  await interaction.reply({
    content: '✅ 이벤트에 참가했습니다!',
    ephemeral: true,
  });

  logger.info(`User ${interaction.user.id} joined event ${event.id}`);
}

async function handleLeave(
  interaction: ButtonInteraction,
  event: any
): Promise<void> {
  const isParticipating = await isParticipant(event.id, interaction.user.id);

  if (!isParticipating) {
    await interaction.reply({
      content: '참가하지 않은 이벤트입니다.',
      ephemeral: true,
    });
    return;
  }

  // 참가자 제거
  await removeParticipant(event.id, interaction.user.id);

  // 생성자가 Leave한 경우
  if (interaction.user.id === event.creator_id) {
    await handleCreatorLeave(event.id);
  } else {
    // 생성자가 재참가한 경우 타이머 취소
    if (event.creator_left_at && interaction.user.id === event.creator_id) {
      clearCreatorLeaveTimer(event.id);
    }
  }

  // 임베드 업데이트
  await updateAnnouncementEmbed(
    interaction.client,
    event,
    event.announcement_msg_id
  );

  // 채널 권한 회수
  if (event.private_channel_id) {
    await revokeChannelAccess(
      interaction.client,
      event.private_channel_id,
      interaction.user.id
    );
  }

  // 0명이 되면 채널 삭제
  const updatedParticipants = await getParticipants(event.id);
  if (updatedParticipants.length === 0 && event.private_channel_id) {
    await deletePrivateChannel(interaction.client, event.private_channel_id);
  }

  await interaction.reply({
    content: '참가를 취소했습니다.',
    ephemeral: true,
  });

  logger.info(`User ${interaction.user.id} left event ${event.id}`);
}
