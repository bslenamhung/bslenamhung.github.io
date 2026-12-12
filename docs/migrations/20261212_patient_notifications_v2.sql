-- BS LÊ NAM HÙNG — patient notification improvements
-- Apply to Supabase project ckwhjyzomppsdplnkdeq after reviewing this change.
-- Safe to re-run.

alter table public.patient_postpartum_profiles
  add column if not exists maternal_follow_up_date date;

create index if not exists patient_postpartum_maternal_followup_idx
  on public.patient_postpartum_profiles (maternal_follow_up_date)
  where maternal_follow_up_date is not null;

-- A doctor reply in the existing patient Q&A creates one private notification.
-- Notification body intentionally contains no clinical details.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.notify_patient_when_doctor_replies()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.sender_role = 'doctor' then
    insert into public.patient_notifications (
      patient_user_id, event_key, notification_type, title, body, event_date, target
    )
    values (
      new.patient_user_id,
      'doctor-message:' || new.id::text,
      'doctor_message',
      'Bác sĩ có thông báo mới',
      'Bác sĩ đã gửi phản hồi cho bạn. Vui lòng mở ứng dụng để xem.',
      (new.created_at at time zone 'Asia/Ho_Chi_Minh')::date,
      'doctorMessage'
    )
    on conflict (patient_user_id, event_key) do nothing;
  end if;
  return new;
end;
$$;

revoke all on function private.notify_patient_when_doctor_replies() from public, anon, authenticated;

drop trigger if exists patient_ai_doctor_message_notification on public.patient_ai_messages;
create trigger patient_ai_doctor_message_notification
after insert on public.patient_ai_messages
for each row
execute function private.notify_patient_when_doctor_replies();
