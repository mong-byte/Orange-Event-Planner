export interface Event {
  id: string;
  creator_id: string;
  guild_id: string;
  title: string;
  description: string | null;
  event_date: string;
  max_participants: number;
  status: 'RECRUITING' | 'MATCHED' | 'COMPLETED';
  announcement_msg_id: string | null;
  private_channel_id: string | null;
  creator_left_at: string | null;
  deleted_at: string | null;
  created_at: string;
}

export interface CreateEventInput {
  creatorId: string;
  guildId: string;
  title: string;
  description?: string;
  eventDate: Date;
  maxParticipants: number;
}
