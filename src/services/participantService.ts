import { supabase } from '../config/supabase';
import { Participant } from '../types/participant';

export async function addParticipant(
  eventId: string,
  userId: string
): Promise<Participant> {
  const { data, error } = await supabase
    .from('participants')
    .insert([
      {
        event_id: eventId,
        user_id: userId,
      },
    ])
    .select()
    .single();

  if (error) throw error;
  return data as Participant;
}

export async function removeParticipant(
  eventId: string,
  userId: string
): Promise<void> {
  const { error } = await supabase
    .from('participants')
    .delete()
    .eq('event_id', eventId)
    .eq('user_id', userId);

  if (error) throw error;
}

export async function getParticipants(eventId: string): Promise<Participant[]> {
  const { data, error } = await supabase
    .from('participants')
    .select('*')
    .eq('event_id', eventId);

  if (error) throw error;
  return data as Participant[];
}

export async function isParticipant(
  eventId: string,
  userId: string
): Promise<boolean> {
  const { data, error } = await supabase
    .from('participants')
    .select('id')
    .eq('event_id', eventId)
    .eq('user_id', userId)
    .single();

  if (error) return false;
  return !!data;
}
