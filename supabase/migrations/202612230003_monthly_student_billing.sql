-- Individual monthly subscription price and month tracking.
alter table public.students add column if not exists monthly_fee numeric(12,2);
alter table public.student_charges add column if not exists billing_month date;
create index if not exists idx_student_charges_student_billing_month on public.student_charges(student_id, billing_month);
comment on column public.students.monthly_fee is 'Individual monthly subscription price for this student.';
comment on column public.student_charges.billing_month is 'First day of the month covered by this charge; null for legacy/non-monthly charges.';
