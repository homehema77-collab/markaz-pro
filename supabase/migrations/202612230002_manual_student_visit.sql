-- Manual attendance for students who do not carry a phone.
create or replace function public.manual_student_visit(p_student_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_staff_id uuid := auth.uid();
  v_student record;
  v_visit record;
  v_now timestamptz := now();
begin
  if v_staff_id is null then
    return jsonb_build_object('success', false, 'message', 'يجب تسجيل الدخول أولاً.');
  end if;

  if not exists (
    select 1 from public.staff_profiles
    where user_id = v_staff_id and active = true and role in ('admin','reception')
  ) then
    return jsonb_build_object('success', false, 'message', 'ليس لديك صلاحية تسجيل الحضور اليدوي.');
  end if;

  select id, full_name, student_code into v_student
  from public.students where id = p_student_id and active = true;

  if not found then
    return jsonb_build_object('success', false, 'message', 'الطالب غير موجود أو غير نشط.');
  end if;

  perform pg_advisory_xact_lock(hashtext(p_student_id::text));

  select id, entry_at into v_visit
  from public.visits
  where student_id = p_student_id and exit_at is null
  order by entry_at desc
  limit 1
  for update;

  if found then
    update public.visits
      set exit_at = v_now, exit_staff = v_staff_id
      where id = v_visit.id;
    return jsonb_build_object('success', true, 'event', 'exit',
      'student_name', v_student.full_name, 'timestamp', v_now, 'visit_id', v_visit.id);
  else
    insert into public.visits(student_id, entry_at, entry_staff)
      values (p_student_id, v_now, v_staff_id)
      returning id into v_visit;
    return jsonb_build_object('success', true, 'event', 'entry',
      'student_name', v_student.full_name, 'timestamp', v_now, 'visit_id', v_visit.id);
  end if;
end;
$$;

revoke all on function public.manual_student_visit(uuid) from public, anon;
grant execute on function public.manual_student_visit(uuid) to authenticated;
