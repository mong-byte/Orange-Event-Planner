import { supabase } from '../config/supabase';
import { CreateEventInput, Event } from '../types/event';

const creatorLeaveTimers = new Map<string, NodeJS.Timeout>();

export async function createEvent(input: CreateEventInput): Promise<Event> {
  const { data, error } = await supabase
    .from('events')
    .insert([
      {
        creator_id: input.creatorId,
        guild_id: input.guildId,
        title: input.title,
        description: input.description || null,
        event_date: input.eventDate.toISOString(),
        max_participants: input.maxParticipants,
        status: 'RECRUITING',
      },
    ])
    .select()
    .single();

  if (error) throw error;
  return data as Event;
}

export async function getEvent(eventId: string): Promise<Event | null> {
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .eq('id', eventId)
    .single();

  if (error) return null;
  return data as Event;
}

export async function updateEventMessageId(
  eventId: string,
  messageId: string
): Promise<void> {
  const { error } = await supabase
    .from('events')
    .update({ announcement_msg_id: messageId })
    .eq('id', eventId);

  if (error) throw error;
}

export async function updateEventChannelId(
  eventId: string,
  channelId: string
): Promise<void> {
  const { error } = await supabase
    .from('events')
    .update({ private_channel_id: channelId })
    .eq('id', eventId);

  if (error) throw error;
}

export async function updateEventStatus(
  eventId: string,
  status: 'RECRUITING' | 'MATCHED' | 'COMPLETED'
): Promise<void> {
  const { error } = await supabase
    .from('events')
    .update({ status })
    .eq('id', eventId);

  if (error) throw error;
}

export async function handleCreatorLeave(eventId: string): Promise<void> {
  await supabase
    .from('events')
    .update({ creator_left_at: new Date().toISOString() })
    .eq('id', eventId);

  // 1시간 후 취소 타이머 설정
  const timer = setTimeout(async () => {
    const event = await getEvent(eventId);
    if (!event) return;

    // 생성자가 다시 참가했는지 확인
    const { data: participants } = await supabase
      .from('participants')
      .select('user_id')
      .eq('event_id', eventId);

    if (participants && participants.some((p: any) => p.user_id === event.creator_id)) {
      // 재참가 했으면 타이머 취소
      await supabase
        .from('events')
        .update({ creator_left_at: null })
        .eq('id', eventId);
      clearCreatorLeaveTimer(eventId);
      return;
    }

    // 이벤트 취소 (채널 삭제는 cleanupService에서 처리)
    await cancelEvent(eventId);
  }, 60 * 60 * 1000); // 1시간

  creatorLeaveTimers.set(eventId, timer);
}

export function clearCreatorLeaveTimer(eventId: string): void {
  const timer = creatorLeaveTimers.get(eventId);
  if (timer) {
    clearTimeout(timer);
    creatorLeaveTimers.delete(eventId);
  }
}

export async function cancelEvent(eventId: string): Promise<void> {
  try {
    // 상태 업데이트 (채널 삭제는 cleanupService의 스케줄러에서 처리)
    await supabase
      .from('events')
      .update({
        status: 'COMPLETED',
        deleted_at: new Date().toISOString(),
      })
      .eq('id', eventId);

    // 타이머 정리
    clearCreatorLeaveTimer(eventId);
  } catch (error) {
    throw error;
  }
}
