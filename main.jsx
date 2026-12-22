
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import { Html5Qrcode } from 'html5-qrcode';
import QRCode from 'qrcode';
import {
  Users, GraduationCap, BookOpen, ScanLine, LogOut, LayoutDashboard,
  Search, RefreshCw, ShieldCheck, Menu, X, Bell, UserRound, CalendarDays,
  Wallet, Copy
} from 'lucide-react';
import './style.css';

const url = import.meta.env.VITE_SUPABASE_URL;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = url && anon ? createClient(url, anon) : null;

const emptyStudent = {
  student_code: '', full_name: '', grade: '',
  guardian_name: '', guardian_whatsapp: ''
};
const emptyTeacher = { full_name: '', subject: '', phone: '' };
const emptyGroup = { group_name: '', grade: '', room: '', teacher_id: '' };
const emptySchedule = {
  group_id: '', day_of_week: '1', starts_at: '16:00', ends_at: '17:00'
};

function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [page, setPage] = useState('home');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [charges, setCharges] = useState([]);
  const [payments, setPayments] = useState([]);
  const [query, setQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [form, setForm] = useState(null);
  const [editing, setEditing] = useState(null);
  const [studentForm, setStudentForm] = useState(emptyStudent);
  const [selected, setSelected] = useState(null);
  const [qrData, setQrData] = useState('');
  const [paymentForm, setPaymentForm] = useState({
    student_id: '', amount: '', notes: ''
  });

  const admin = profile?.role === 'admin';

  useEffect(() => {
    if (!supabase) return;
    let alive = true;

    supabase.auth.getSession().then(({ data, error: e }) => {
      if (alive) {
        if (e) setError(e.message);
        setSession(data?.session || null);
      }
    });

    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((event, next) => {
        if (!alive) return;
        setSession(next);
        if (event === 'PASSWORD_RECOVERY') setPage('reset-password');
        if (event === 'SIGNED_OUT') {
          setProfile(null);
          setPage('home');
        }
      });

    return () => {
      alive = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (session) loadProfile();
    else setProfile(null);
  }, [session]);

  useEffect(() => {
    if (!session) return;
    loadPageData();
  }, [session, page]);

  async function loadProfile() {
    const { data, error: e } = await supabase
      .from('staff_profiles')
      .select('user_id,full_name,role,active')
      .eq('user_id', session.user.id)
      .maybeSingle();

    if (e) setError('تعذر تحميل الصلاحيات: ' + e.message);
    else if (!data?.active) setError('الحساب غير مفعّل أو لا يوجد له ملف موظف.');
    else setProfile(data);
  }

  async function loadPageData() {
    if (page === 'home') {
      await Promise.all([
        loadStudents(false), loadTeachers(false), loadGroups(false)
      ]);
    }
    if (page === 'students') await loadStudents();
    if (page === 'teachers') await loadTeachers();
    if (page === 'groups') await loadGroups();
    if (page === 'schedules') await loadSchedules();
    if (page === 'finance') await loadFinance();
  }

  async function runLoad(fn) {
    setBusy(true);
    setError('');
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  }

  async function loadStudents(show = true) {
    if (show) setBusy(true);
    const { data, error: e } = await supabase
      .from('students')
      .select('id,student_code,full_name,grade,active,created_at')
      .order('full_name');

    if (e) setError('تعذر تحميل الطلاب: ' + e.message);
    else setStudents(data || []);
    if (show) setBusy(false);
  }

  async function loadTeachers() {
    await runLoad(async () => {
      const { data, error: e } = await supabase
        .from('teachers')
        .select('*')
        .order('full_name');
      if (e) setError('تعذر تحميل المدرسين: ' + e.message);
      else setTeachers(data || []);
    });
  }

  async function loadGroups() {
    await runLoad(async () => {
      const { data, error: e } = await supabase
        .from('teaching_groups')
        .select('id,group_name,grade,room,active,teacher_id,teachers(full_name)')
        .order('group_name');
      if (e) setError('تعذر تحميل المجموعات: ' + e.message);
      else setGroups(data || []);
    });
  }

  async function loadSchedules() {
    await runLoad(async () => {
      const { data, error: e } = await supabase
        .from('schedules')
        .select('id,group_id,day_of_week,starts_at,ends_at,teaching_groups(group_name)')
        .order('day_of_week')
        .order('starts_at');
      if (e) setError('تعذر تحميل الجداول: ' + e.message);
      else setSchedules(data || []);
    });
  }

  async function loadFinance() {
    await runLoad(async () => {
      const [c, p] = await Promise.all([
        supabase.from('student_charges')
          .select('id,student_id,amount,due_date,status,charge_type,students(full_name)')
          .order('due_date', { ascending: false }),
        supabase.from('student_payments')
          .select('id,student_id,amount,paid_at,notes,students(full_name)')
          .order('paid_at', { ascending: false })
      ]);
      if (c.error) setError('تعذر تحميل المستحقات: ' + c.error.message);
      else setCharges(c.data || []);
      if (p.error) setError('تعذر تحميل المدفوعات: ' + p.error.message);
      else setPayments(p.data || []);
    });
  }

  async function signIn(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    const { error: e2 } = await supabase.auth.signInWithPassword({
      email: email.trim(), password
    });
    setBusy(false);
    if (e2) setError(e2.message);
  }

  async function signOut() {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setPage('home');
  }

  async function saveStudent(e) {
    e.preventDefault();
    if (!admin) return setError('الإضافة للمدير فقط.');

    const p = {
      p_student_code: studentForm.student_code.trim(),
      p_full_name: studentForm.full_name.trim(),
      p_grade: studentForm.grade.trim(),
      p_guardian_name: studentForm.guardian_name.trim(),
      p_guardian_whatsapp: studentForm.guardian_whatsapp.trim()
    };

    if (Object.values(p).some(v => !v)) {
      return setError('أكمل كل البيانات.');
    }

    setBusy(true);
    const { error: e2 } = await supabase.rpc(
      'create_student_with_guardian', p
    );
    setBusy(false);

    if (e2) return setError(e2.message);
    setStudentForm(emptyStudent);
    setForm(null);
    setNotice('تمت إضافة الطالب وربطه بولي الأمر.');
    loadStudents(false);
  }

  async function saveEntity(e, table, fields, label) {
    e.preventDefault();
    if (!admin) return setError('هذه العملية للمدير فقط.');

    const values = {};
    fields.forEach(k => {
      values[k] = form[k] === '' ? null : form[k];
    });

    setBusy(true);
    const request = editing
      ? supabase.from(table).update(values).eq('id', editing.id)
      : supabase.from(table).insert(values);

    const { error: e2 } = await request;
    setBusy(false);

    if (e2) return setError('تعذر حفظ ' + label + ': ' + e2.message);
    setForm(null);
    setEditing(null);
    setNotice('تم حفظ ' + label + ' بنجاح.');

    if (table === 'teachers') loadTeachers();
    if (table === 'teaching_groups') loadGroups();
    if (table === 'schedules') loadSchedules();
  }

  function beginAdd(defaults) {
    setEditing(null);
    setForm(defaults);
    setError('');
    setNotice('');
  }

  function beginEdit(item, fields) {
    const values = {};
    fields.forEach(k => values[k] = item[k] ?? '');
    setEditing(item);
    setForm(values);
    setError('');
    setNotice('');
  }

  async function toggleRow(table, item, reload) {
    if (!admin) return setError('هذه العملية للمدير فقط.');
    const { error: e } = await supabase
      .from(table)
      .update({ active: !item.active })
      .eq('id', item.id);

    if (e) setError(e.message);
    else {
      setNotice(item.active
        ? 'تم الإيقاف مع الاحتفاظ بالبيانات.'
        : 'تمت إعادة التفعيل.');
      reload();
    }
  }

  async function deleteRow(table, item, label, reload) {
    if (!admin) return setError('الحذف للمدير فقط.');
    if (!window.confirm(`تأكيد الحذف النهائي لـ ${label}؟`)) return;

    const { error: e } = await supabase
      .from(table)
      .delete()
      .eq('id', item.id);

    if (e) setError('لم يتم الحذف: ' + e.message);
    else {
      setNotice('تم الحذف.');
      reload();
    }
  }

  async function issueQR(student) {
    if (!admin) return setError('إصدار QR للمدير فقط.');
    setBusy(true);
    const { data, error: e } = await supabase.rpc(
      'issue_student_qr', { p_student_id: student.id }
    );
    setBusy(false);
    if (e) return setError(e.message);
    setQrData(data);
    setSelected(student);
    setPage('student-qr');
  }

  async function processQR(token) {
    const { data, error: e } = await supabase.rpc(
      'process_student_qr', { p_token: token }
    );
    if (e) throw e;
    return data;
  }

  async function addPayment(e) {
    e.preventDefault();
    if (!admin) return setError('تسجيل المدفوعات للمدير فقط.');

    const amount = Number(paymentForm.amount);
    if (!paymentForm.student_id || !Number.isFinite(amount) || amount <= 0) {
      return setError('اختر الطالب واكتب مبلغًا صحيحًا.');
    }

    setBusy(true);
    const { error: e2 } = await supabase.from('student_payments').insert({
      student_id: paymentForm.student_id,
      amount,
      notes: paymentForm.notes || null
    });
    setBusy(false);

    if (e2) return setError('تعذر تسجيل الدفعة: ' + e2.message);
    setPaymentForm({ student_id: '', amount: '', notes: '' });
    setNotice('تم تسجيل الدفعة.');
    loadFinance();
  }

  const nav = [
    ['home', 'لوحة التحكم', LayoutDashboard],
    ['students', 'الطلاب', Users],
    ['teachers', 'المدرسون', GraduationCap],
    ['groups', 'المجموعات', BookOpen],
    ['schedules', 'الجداول', CalendarDays],
    ['scan', 'مسح QR', ScanLine],
    ['finance', 'الحسابات', Wallet]
  ];

  if (page === 'reset-password') {
    return (
      <div className="login-wrap">
        <div className="login-card">
          <h1>تعيين كلمة مرور جديدة</h1>
          <form onSubmit={async e => {
            e.preventDefault();
            if (newPassword.length < 8 || newPassword !== confirmPassword) {
              return setError('تأكد من كلمة المرور (8 أحرف على الأقل).');
            }
            setBusy(true);
            const { error: e2 } = await supabase.auth.updateUser({
              password: newPassword
            });
            setBusy(false);
            if (e2) setError(e2.message);
            else {
              setNotice('تم تغيير كلمة المرور.');
              await signOut();
            }
          }}>
            <label>كلمة المرور الجديدة</label>
            <input type="password" value={newPassword}
              onChange={e => setNewPassword(e.target.value)} required />
            <label>تأكيد كلمة المرور</label>
            <input type="password" value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)} required />
            <button className="primary full" disabled={busy}>حفظ</button>
          </form>
          {error && <div className="alert error">{error}</div>}
          {notice && <div className="alert info">{notice}</div>}
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="login-wrap">
        <div className="login-card">
          <div className="brand-mark">RP</div>
          <p className="eyebrow">ALROWAD PRO</p>
          <h1>إدارة السنتر التعليمي</h1>
          <p className="muted">سجّل الدخول بحساب الموظف.</p>
          <form onSubmit={signIn}>
            <label>البريد الإلكتروني</label>
            <input type="email" value={email}
              onChange={e => setEmail(e.target.value)} required />
            <label>كلمة المرور</label>
            <input type="password" value={password}
              onChange={e => setPassword(e.target.value)} required />
            <button className="primary full" disabled={busy}>
              {busy ? 'جارٍ الدخول...' : 'تسجيل الدخول'}
            </button>
          </form>
          {error && <div className="alert error">{error}</div>}
          {!supabase && <div className="alert info">إعدادات Supabase غير موجودة.</div>}
          <div className="secure">
            <ShieldCheck size={16} /> لا تشارك كلمة المرور أو مفاتيح المشروع.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <aside className={mobileOpen ? 'sidebar open' : 'sidebar'}>
        <div className="brand">
          <div className="brand-mark small">RP</div>
          <div><b>سنتر الرواد برو</b><small>إدارة السنتر</small></div>
          <button className="icon-btn mobile-close"
            onClick={() => setMobileOpen(false)}><X /></button>
        </div>

        <div className="nav-label">القائمة الرئيسية</div>
        {nav.filter(([id]) => id !== 'finance' || admin).map(([id, label, Icon]) => (
          <button key={id}
            className={'nav-item ' + (page === id ? 'active' : '')}
            onClick={() => {
              setPage(id);
              setMobileOpen(false);
              setError('');
              setNotice('');
            }}>
            <Icon size={19} />{label}
          </button>
        ))}

        <div className="sidebar-bottom">
          <div className="user-mini">
            <UserRound />
            <div>
              <b>{profile?.full_name || session.user.email}</b>
              <small>{admin ? 'مدير السنتر' :
                profile?.role === 'reception' ? 'موظف استقبال' : 'حساب مسجل'}</small>
            </div>
          </div>
          <button className="nav-item" onClick={signOut}>
            <LogOut size={19} /> تسجيل الخروج
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn"
            onClick={() => setMobileOpen(true)}><Menu /></button>
          <div>
            <b>{nav.find(n => n[0] === page)?.[1] || 'سنتر الرواد برو'}</b>
            <small>مرحباً بك في سنتر الرواد برو</small>
          </div>
          <button className="icon-btn" title="الإشعارات"><Bell /></button>
        </header>

        <div className="content">
          {error && <div className="alert error">{error}</div>}
          {notice && <div className="alert info">{notice}</div>}

          {page === 'home' && <>
            <div className="welcome">
              <div>
                <p className="eyebrow">لوحة الإدارة</p>
                <h1>كل تفاصيل السنتر في مكان واحد</h1>
                <p>إدارة الطلاب والمدرسين والمجموعات والحضور.</p>
              </div>
              <div className="welcome-icon"><LayoutDashboard size={42} /></div>
            </div>
            <div className="stats">
              <Stat icon={Users} title="الطلاب" value={students.length} hint="إجمالي الطلاب" />
              <Stat icon={GraduationCap} title="المدرسون" value={teachers.length} hint="إجمالي المدرسين" />
              <Stat icon={BookOpen} title="المجموعات" value={groups.length} hint="إجمالي المجموعات" />
              <Stat icon={CalendarDays} title="الجداول" value={schedules.length} hint="المواعيد المسجلة" />
            </div>
          </>}

          {page === 'students' && <>
            <Head title="الطلاب" sub="إدارة بيانات الطلاب وأولياء الأمور"
              refresh={() => loadStudents()} />
            {admin && <button className="primary" onClick={() => {
              setStudentForm(emptyStudent); setForm({ kind: 'student' });
            }}>＋ إضافة طالب</button>}

            {form?.kind === 'student' && <PanelForm title="إضافة طالب"
              onSubmit={saveStudent} busy={busy} cancel={() => setForm(null)}>
              <Field label="كود الطالب" value={studentForm.student_code}
                change={v => setStudentForm({ ...studentForm, student_code: v })} />
              <Field label="اسم الطالب" value={studentForm.full_name}
                change={v => setStudentForm({ ...studentForm, full_name: v })} />
              <Field label="الصف" value={studentForm.grade}
                change={v => setStudentForm({ ...studentForm, grade: v })} />
              <Field label="اسم ولي الأمر" value={studentForm.guardian_name}
                change={v => setStudentForm({ ...studentForm, guardian_name: v })} />
              <Field label="واتساب ولي الأمر" value={studentForm.guardian_whatsapp}
                change={v => setStudentForm({ ...studentForm, guardian_whatsapp: v })} />
            </PanelForm>}

            {editing && page === 'students' && <PanelForm title="تعديل الطالب"
              onSubmit={async e => {
                e.preventDefault();
                const { error: e2 } = await supabase.from('students').update({
                  student_code: form.student_code,
                  full_name: form.full_name,
                  grade: form.grade || null
                }).eq('id', editing.id);
                if (e2) setError(e2.message);
                else {
                  setNotice('تم تعديل الطالب.');
                  setEditing(null); setForm(null); loadStudents();
                }
              }}
              cancel={() => { setEditing(null); setForm(null); }}>
              <Field label="الكود" value={form.student_code}
                change={v => setForm({ ...form, student_code: v })} />
              <Field label="الاسم" value={form.full_name}
                change={v => setForm({ ...form, full_name: v })} />
              <Field label="الصف" value={form.grade}
                change={v => setForm({ ...form, grade: v })} />
            </PanelForm>}

            <SearchBox query={query} setQuery={setQuery} />
            <DataTable
              headers={['الكود', 'الاسم', 'الصف', 'الحالة', 'QR', ...(admin ? ['الإجراءات'] : [])]}
              rows={students.filter(s =>
                (s.full_name || '').includes(query) ||
                (s.student_code || '').includes(query)
              ).map(s => <>
                <td>{s.student_code}</td>
                <td>{s.full_name}</td>
                <td>{s.grade || '—'}</td>
                <td>{s.active ? 'نشط' : 'متوقف'}</td>
                <td><button className="text-btn" disabled={!s.active}
                  onClick={() => issueQR(s)}>إصدار QR</button></td>
                {admin && <td>
                  <button className="text-btn"
                    onClick={() => beginEdit(s, ['student_code', 'full_name', 'grade'])}>تعديل</button>
                  <button className="text-btn"
                    onClick={() => toggleRow('students', s, loadStudents)}>
                    {s.active ? 'إيقاف' : 'تفعيل'}</button>
                  <button className="text-btn"
                    onClick={() => deleteRow('students', s, 'الطالب ' + s.full_name, loadStudents)}>حذف</button>
                </td>}
              </>)}
            />
          </>}

          {page === 'teachers' && <>
            <Head title="المدرسون" sub="إضافة وتعديل وإيقاف المدرسين" refresh={loadTeachers} />
            {admin && <button className="primary"
              onClick={() => beginAdd(emptyTeacher)}>＋ إضافة مدرس</button>}
            {form && page === 'teachers' && <PanelForm
              title={editing ? 'تعديل مدرس' : 'مدرس جديد'}
              onSubmit={e => saveEntity(e, 'teachers',
                ['full_name', 'subject', 'phone'], 'المدرس')}
              busy={busy} cancel={() => { setForm(null); setEditing(null); }}>
              <Field label="اسم المدرس" value={form.full_name}
                change={v => setForm({ ...form, full_name: v })} />
              <Field label="المادة" value={form.subject}
                change={v => setForm({ ...form, subject: v })} />
              <Field label="الهاتف" value={form.phone}
                change={v => setForm({ ...form, phone: v })} />
            </PanelForm>}
            <DataTable headers={['الاسم', 'المادة', 'الهاتف', 'الحالة', ...(admin ? ['الإجراءات'] : [])]}
              rows={teachers.map(t => <>
                <td>{t.full_name}</td><td>{t.subject || '—'}</td>
                <td>{t.phone || '—'}</td><td>{t.active ? 'نشط' : 'متوقف'}</td>
                {admin && <td>
                  <button className="text-btn"
                    onClick={() => beginEdit(t, ['full_name', 'subject', 'phone'])}>تعديل</button>
                  <button className="text-btn"
                    onClick={() => toggleRow('teachers', t, loadTeachers)}>
                    {t.active ? 'إيقاف' : 'تفعيل'}</button>
                  <button className="text-btn"
                    onClick={() => deleteRow('teachers', t, 'المدرس ' + t.full_name, loadTeachers)}>حذف</button>
                </td>}
              </>)} />
          </>}

          {page === 'groups' && <>
            <Head title="المجموعات" sub="إدارة المجموعات وربط المدرسين" refresh={loadGroups} />
            {admin && <button className="primary"
              onClick={() => beginAdd(emptyGroup)}>＋ إضافة مجموعة</button>}
            {form && page === 'groups' && <PanelForm
              title={editing ? 'تعديل مجموعة' : 'مجموعة جديدة'}
              onSubmit={e => saveEntity(e, 'teaching_groups',
                ['group_name', 'grade', 'room', 'teacher_id'], 'المجموعة')}
              busy={busy} cancel={() => { setForm(null); setEditing(null); }}>
              <Field label="اسم المجموعة" value={form.group_name}
                change={v => setForm({ ...form, group_name: v })} />
              <Field label="الصف" value={form.grade}
                change={v => setForm({ ...form, grade: v })} />
              <Field label="القاعة" value={form.room}
                change={v => setForm({ ...form, room: v })} />
              <label>المدرس
                <select value={form.teacher_id || ''}
                  onChange={e => setForm({ ...form, teacher_id: e.target.value })}>
                  <option value="">بدون مدرس</option>
                  {teachers.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}
                </select>
              </label>
            </PanelForm>}
            <DataTable headers={['المجموعة', 'المدرس', 'الصف', 'القاعة', 'الحالة', ...(admin ? ['الإجراءات'] : [])]}
              rows={groups.map(g => <>
                <td>{g.group_name}</td><td>{g.teachers?.full_name || '—'}</td>
                <td>{g.grade || '—'}</td><td>{g.room || '—'}</td>
                <td>{g.active ? 'نشطة' : 'متوقفة'}</td>
                {admin && <td>
                  <button className="text-btn"
                    onClick={() => beginEdit(g, ['group_name', 'grade', 'room', 'teacher_id'])}>تعديل</button>
                  <button className="text-btn"
                    onClick={() => toggleRow('teaching_groups', g, loadGroups)}>
                    {g.active ? 'إيقاف' : 'تفعيل'}</button>
                  <button className="text-btn"
                    onClick={() => deleteRow('teaching_groups', g, 'المجموعة ' + g.group_name, loadGroups)}>حذف</button>
                </td>}
              </>)} />
          </>}

          {page === 'schedules' && <>
            <Head title="الجداول والحصص" sub="مواعيد المجموعات الأسبوعية" refresh={loadSchedules} />
            {admin && <button className="primary"
              onClick={() => beginAdd(emptySchedule)}>＋ إضافة موعد</button>}
            {form && page === 'schedules' && <PanelForm title="موعد جديد"
              onSubmit={e => saveEntity(e, 'schedules',
                ['group_id', 'day_of_week', 'starts_at', 'ends_at'], 'الموعد')}
              busy={busy} cancel={() => setForm(null)}>
              <label>المجموعة
                <select required value={form.group_id}
                  onChange={e => setForm({ ...form, group_id: e.target.value })}>
                  <option value="">اختر مجموعة</option>
                  {groups.filter(g => g.active).map(g =>
                    <option key={g.id} value={g.id}>{g.group_name}</option>)}
                </select>
              </label>
              <label>اليوم
                <select value={form.day_of_week}
                  onChange={e => setForm({ ...form, day_of_week: e.target.value })}>
                  {['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
                    .map((d, i) => <option key={i} value={i}>{d}</option>)}
                </select>
              </label>
              <Field label="من" type="time" value={form.starts_at}
                change={v => setForm({ ...form, starts_at: v })} />
              <Field label="إلى" type="time" value={form.ends_at}
                change={v => setForm({ ...form, ends_at: v })} />
            </PanelForm>}
            <DataTable headers={['المجموعة', 'اليوم', 'من', 'إلى', ...(admin ? ['الإجراءات'] : [])]}
              rows={schedules.map(s => <>
                <td>{s.teaching_groups?.group_name || '—'}</td>
                <td>{['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][s.day_of_week] || '—'}</td>
                <td>{String(s.starts_at || '').slice(0, 5)}</td>
                <td>{String(s.ends_at || '').slice(0, 5)}</td>
                {admin && <td><button className="text-btn"
                  onClick={() => deleteRow('schedules', s, 'الموعد', loadSchedules)}>حذف</button></td>}
              </>)} />
          </>}

          {page === 'finance' && admin && <>
            <Head title="الحسابات والمدفوعات"
              sub="تسجيل المقبوضات ومراجعة السجلات" refresh={loadFinance} />
            <div className="panel">
              <h2>تسجيل دفعة نقدية</h2>
              <form onSubmit={addPayment} style={{ display: 'grid', gap: 12 }}>
                <label>الطالب
                  <select required value={paymentForm.student_id}
                    onChange={e => setPaymentForm({ ...paymentForm, student_id: e.target.value })}>
                    <option value="">اختر الطالب</option>
                    {students.map(s => <option key={s.id} value={s.id}>
                      {s.full_name} - {s.student_code}
                    </option>)}
                  </select>
                </label>
                <Field label="المبلغ بالجنيه" type="number"
                  value={paymentForm.amount}
                  change={v => setPaymentForm({ ...paymentForm, amount: v })} />
                <Field label="ملاحظات" value={paymentForm.notes}
                  change={v => setPaymentForm({ ...paymentForm, notes: v })} />
                <button className="primary" disabled={busy}>تسجيل الدفعة</button>
              </form>
            </div>
            <h2>المدفوعات المسجلة</h2>
            <DataTable headers={['الطالب', 'المبلغ', 'التاريخ', 'ملاحظات']}
              rows={payments.map(p => <>
                <td>{p.students?.full_name || '—'}</td>
                <td>{Number(p.amount).toFixed(2)} ج</td>
                <td>{p.paid_at ? new Date(p.paid_at).toLocaleString('ar-EG') : '—'}</td>
                <td>{p.notes || '—'}</td>
              </>)} />
            <h2>المستحقات</h2>
            <DataTable headers={['الطالب', 'نوع المستحق', 'المبلغ', 'تاريخ الاستحقاق', 'الحالة']}
              rows={charges.map(c => <>
                <td>{c.students?.full_name || '—'}</td>
                <td>{c.charge_type || '—'}</td>
                <td>{Number(c.amount).toFixed(2)} ج</td>
                <td>{c.due_date || '—'}</td>
                <td>{c.status || '—'}</td>
              </>)} />
            <p className="muted">
              هذه الشاشة تعرض المستحقات الموجودة وتسجل المدفوعات فقط؛
              لا تنشئ رسومًا تلقائيًا ولا توزع الدفعات على المستحقات بعد.
            </p>
          </>}

          {page === 'scan' && <Scanner onScan={processQR} />}

          {page === 'student-qr' && <>
            <Head title="بطاقة الطالب" sub="رمز QR الخاص بالطالب" />
            <div className="qr-card">
              <h2>{selected?.full_name}</h2>
              <p>{selected?.student_code} · {selected?.grade || '—'}</p>
              <QRCodeCanvas value={qrData} />
              <p className="muted">احتفظ بالرمز وأرسله للطالب بطريقة آمنة.</p>
              <button className="secondary"
                onClick={() => navigator.clipboard?.writeText(qrData)}>
                <Copy size={16} /> نسخ الرمز
              </button>
              <button className="secondary" onClick={() => setPage('students')}>
                العودة للطلاب
              </button>
            </div>
          </>}
        </div>
      </main>
    </div>
  );
}

function Head({ title, sub, refresh }) {
  return <div className="section-head">
    <div><h1>{title}</h1><p>{sub}</p></div>
    {refresh && <button className="secondary" onClick={refresh}>
      <RefreshCw size={16} /> تحديث
    </button>}
  </div>;
}

function Field({ label, value, change, type = 'text' }) {
  return <label>{label}
    <input type={type} value={value ?? ''}
      onChange={e => change(e.target.value)} required={label !== 'ملاحظات'} />
  </label>;
}

function SearchBox({ query, setQuery }) {
  return <div className="toolbar">
    <div className="search">
      <Search size={18} />
      <input value={query} onChange={e => setQuery(e.target.value)}
        placeholder="بحث..." />
    </div>
  </div>;
}

function PanelForm({ title, onSubmit, children, cancel, busy }) {
  return <div className="panel" style={{ margin: '16px 0' }}>
    <h2>{title}</h2>
    <form onSubmit={onSubmit} style={{ display: 'grid', gap: 12 }}>
      {children}
      <div style={{ display: 'flex', gap: 8 }}>
        <button className="primary" disabled={busy}>حفظ</button>
        <button type="button" className="secondary" onClick={cancel}>إلغاء</button>
      </div>
    </form>
  </div>;
}

function DataTable({ headers, rows }) {
  return <div className="table-wrap">
    <table>
      <thead><tr>{headers.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
      <tbody>
        {rows.length ? rows.map((r, i) => <tr key={i}>{r}</tr>) :
          <tr><td colSpan={headers.length} className="empty">لا توجد بيانات لعرضها.</td></tr>}
      </tbody>
    </table>
  </div>;
}

function Stat({ icon: Icon, title, value, hint }) {
  return <div className="stat">
    <div className="stat-icon"><Icon /></div>
    <div><small>{title}</small><strong>{value}</strong><p>{hint}</p></div>
  </div>;
}

function QRCodeCanvas({ value }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current && value) {
      QRCode.toCanvas(ref.current, value, { width: 220, margin: 2 }, () => {});
    }
  }, [value]);
  return <canvas ref={ref} />;
}

function Scanner({ onScan }) {
  const [result, setResult] = useState(null);
  const [err, setErr] = useState('');
  const [running, setRunning] = useState(false);
  const scanner = useRef(null);
  const processing = useRef(false);

  async function start() {
    setErr('');
    setResult(null);
    try {
      const instance = new Html5Qrcode('qr-reader');
      scanner.current = instance;
      await instance.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        async token => {
          if (processing.current) return;
          processing.current = true;
          try {
            await instance.stop();
            setRunning(false);
            setResult(await onScan(token));
          } catch (e) {
            setErr('تعذر تسجيل الحركة: ' + (e?.message || 'خطأ'));
          } finally {
            processing.current = false;
          }
        },
        () => {}
      );
      setRunning(true);
    } catch {
      setErr('تعذر تشغيل الكاميرا. اسمح للمتصفح باستخدام الكاميرا وافتح الموقع عبر HTTPS.');
    }
  }

  async function stop() {
    try { await scanner.current?.stop(); } catch {}
    scanner.current = null;
    setRunning(false);
  }

  return <>
    <Head title="مسح QR" sub="امسح بطاقة الطالب لتسجيل الدخول أو الخروج" />
    <div className="scanner-card">
      <div id="qr-reader" />
      <button className="primary" onClick={running ? stop : start}>
        {running ? 'إيقاف الكاميرا' : 'تشغيل الكاميرا'}
      </button>
      {result && <div className="alert info">
        تم تسجيل {result.event === 'entry' ? 'دخول' : 'خروج'} الطالب:
        <b>{result.student_name}</b>
      </div>}
      {err && <div className="alert error">{err}</div>}
    </div>
  </>;
}

createRoot(document.getElementById('root')).render(<App />);
