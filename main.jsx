import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import { Html5Qrcode } from 'html5-qrcode';
import QRCode from 'qrcode';
import {
  Users, GraduationCap, BookOpen, ScanLine, LogOut, LayoutDashboard,
  Search, RefreshCw, ShieldCheck, Menu, X, Bell, UserRound, CalendarDays, Copy
} from 'lucide-react';
import './style.css';

const url = import.meta.env.VITE_SUPABASE_URL;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = url && anon ? createClient(url, anon) : null;

function App() {
  const [session, setSession] = useState(null);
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
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [qrData, setQrData] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profile, setProfile] = useState(null);
  const [showStudentForm, setShowStudentForm] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [editForm, setEditForm] = useState({
    student_code: '', full_name: '', grade: ''
  });
  const [studentForm, setStudentForm] = useState({
    student_code: '',
    full_name: '',
    grade: '',
    guardian_name: '',
    guardian_whatsapp: ''
  });

  useEffect(() => {
    if (!supabase) return;
    let active = true;

    supabase.auth.getSession().then(({ data, error: e }) => {
      if (!active) return;
      if (e) setError(e.message);
      setSession(data?.session ?? null);
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;
      setSession(nextSession);

      if (event === 'PASSWORD_RECOVERY') {
        setError('');
        setNotice('');
        setPage('reset-password');
      }

      if (event === 'SIGNED_OUT') {
        setProfile(null);
        setPage('home');
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (session) loadProfile();
    else setProfile(null);
  }, [session]);

  useEffect(() => {
    if (!session) return;
    if (page === 'students') loadStudents();
    if (page === 'teachers') loadTeachers();
    if (page === 'groups') loadGroups();
  }, [session, page]);

  async function loadProfile() {
    if (!supabase || !session) return;

    const { data, error: e } = await supabase
      .from('staff_profiles')
      .select('user_id,full_name,role,active')
      .eq('user_id', session.user.id)
      .maybeSingle();

    if (e) {
      setError('تعذر تحميل صلاحيات الحساب: ' + e.message);
    } else if (!data || !data.active) {
      setError('الحساب غير مفعّل أو لا يوجد له ملف موظف.');
    } else {
      setProfile(data);
    }
  }

  async function signIn(e) {
    e.preventDefault();
    setError('');
    setNotice('');

    if (!supabase) {
      return setError('إعدادات Supabase غير موجودة في Vercel.');
    }

    setBusy(true);
    const { error: e2 } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password
    });
    setBusy(false);

    if (e2) setError(e2.message);
  }

  async function sendResetEmail(e) {
    e.preventDefault();
    setError('');
    setNotice('');

    if (!supabase) {
      return setError('إعدادات Supabase غير متاحة.');
    }

    if (!email.trim()) {
      return setError('اكتب البريد الإلكتروني أولاً.');
    }

    setBusy(true);
    const { error: resetError } =
      await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin + '/'
      });
    setBusy(false);

    if (resetError) {
      setError(resetError.message);
    } else {
      setNotice('تم إرسال رابط الاستعادة. افتحه لإدخال كلمة المرور الجديدة.');
    }
  }

  async function updatePassword(e) {
    e.preventDefault();
    setError('');
    setNotice('');

    if (!supabase) {
      return setError('إعدادات Supabase غير متاحة.');
    }

    if (newPassword.length < 8) {
      return setError('كلمة المرور يجب ألا تقل عن 8 أحرف.');
    }

    if (newPassword !== confirmPassword) {
      return setError('تأكيد كلمة المرور غير مطابق.');
    }

    setBusy(true);
    const { error: updateError } =
      await supabase.auth.updateUser({ password: newPassword });
    setBusy(false);

    if (updateError) {
      setError(updateError.message);
    } else {
      setNotice('تم تغيير كلمة المرور بنجاح. يمكنك تسجيل الدخول.');
      setNewPassword('');
      setConfirmPassword('');
      await supabase.auth.signOut();
      setPage('home');
    }
  }

  async function loadStudents() {
    setBusy(true);
    setError('');

    const { data, error: e } = await supabase
      .from('students')
      .select('id,student_code,full_name,grade,active,created_at')
      .order('full_name');

    if (e) setError('تعذر تحميل الطلاب: ' + e.message);
    else setStudents(data || []);

    setBusy(false);
  }

  async function addStudent(e) {
    e.preventDefault();
    setError('');
    setNotice('');

    if (profile?.role !== 'admin') {
      return setError('إضافة الطلاب متاحة للمدير فقط.');
    }

    const payload = {
      p_student_code: studentForm.student_code.trim(),
      p_full_name: studentForm.full_name.trim(),
      p_grade: studentForm.grade.trim(),
      p_guardian_name: studentForm.guardian_name.trim(),
      p_guardian_whatsapp: studentForm.guardian_whatsapp.trim()
    };

    if (Object.values(payload).some(v => !v)) {
      return setError('أكمل جميع البيانات المطلوبة.');
    }

    setBusy(true);
    const { error: e2 } = await supabase.rpc(
      'create_student_with_guardian',
      payload
    );
    setBusy(false);

    if (e2) {
      return setError('تعذر حفظ الطالب وولي الأمر: ' + e2.message);
    }

    setStudentForm({
      student_code: '',
      full_name: '',
      grade: '',
      guardian_name: '',
      guardian_whatsapp: ''
    });

    setShowStudentForm(false);
    setNotice('تم حفظ الطالب وربطه بولي الأمر بنجاح.');
    await loadStudents();
  }

  function startEditStudent(student) {
    setEditingStudent(student);
    setEditForm({
      student_code: student.student_code || '',
      full_name: student.full_name || '',
      grade: student.grade || ''
    });
    setError('');
    setNotice('');
  }

  async function saveStudentEdit(e) {
    e.preventDefault();

    if (profile?.role !== 'admin' || !editingStudent) {
      return setError('التعديل متاح للمدير فقط.');
    }

    if (!editForm.student_code.trim() || !editForm.full_name.trim()) {
      return setError('كود الطالب والاسم مطلوبان.');
    }

    setBusy(true);
    setError('');
    setNotice('');

    const { error: e2 } = await supabase
      .from('students')
      .update({
        student_code: editForm.student_code.trim(),
        full_name: editForm.full_name.trim(),
        grade: editForm.grade.trim() || null
      })
      .eq('id', editingStudent.id);

    setBusy(false);

    if (e2) {
      return setError('تعذر تعديل الطالب: ' + e2.message);
    }

    setEditingStudent(null);
    setNotice('تم تعديل بيانات الطالب بنجاح.');
    await loadStudents();
  }

  async function toggleStudentActive(student) {
    if (profile?.role !== 'admin') {
      return setError('تغيير حالة الطالب متاح للمدير فقط.');
    }

    const next = !student.active;

    if (!window.confirm(
      next
        ? `هل تريد إعادة تفعيل الطالب ${student.full_name}؟`
        : `هل تريد إيقاف الطالب ${student.full_name}؟ ستظل سجلاته محفوظة.`
    )) return;

    setBusy(true);
    setError('');
    setNotice('');

    const { error: e2 } = await supabase
      .from('students')
      .update({ active: next })
      .eq('id', student.id);

    setBusy(false);

    if (e2) {
      return setError('تعذر تغيير حالة الطالب: ' + e2.message);
    }

    setNotice(
      next
        ? 'تمت إعادة تفعيل الطالب.'
        : 'تم إيقاف الطالب مع الاحتفاظ بسجلاته.'
    );

    await loadStudents();
  }

  async function deleteStudent(student) {
    if (profile?.role !== 'admin') {
      return setError('الحذف متاح للمدير فقط.');
    }

    if (!window.confirm(
      `حذف نهائي للطالب ${student.full_name}؟ سيتم حذف سجلات الدخول والحضور المرتبطة به. لا يمكن التراجع.`
    )) return;

    if (!window.confirm('تأكيد أخير: هل أنت متأكد من الحذف النهائي؟')) return;

    setBusy(true);
    setError('');
    setNotice('');

    const { error: e2 } = await supabase.rpc(
      'delete_student_permanently',
      { p_student_id: student.id }
    );

    setBusy(false);

    if (e2) {
      return setError('لم يتم الحذف: ' + e2.message);
    }

    setNotice('تم حذف الطالب نهائيًا.');
    await loadStudents();
  }

  async function loadTeachers() {
    setBusy(true);
    setError('');

    const { data, error: e } = await supabase
      .from('teachers')
      .select('id,full_name,subject,phone,active')
      .order('full_name');

    if (e) setError('تعذر تحميل المدرسين: ' + e.message);
    else setTeachers(data || []);

    setBusy(false);
  }

  async function loadGroups() {
    setBusy(true);
    setError('');

    const { data, error: e } = await supabase
      .from('teaching_groups')
      .select('id,group_name,grade,room,active,teacher_id,teachers(full_name)')
      .order('group_name');

    if (e) setError('تعذر تحميل المجموعات: ' + e.message);
    else setGroups(data || []);

    setBusy(false);
  }

  async function issueQR(student) {
    if (profile?.role !== 'admin') {
      return setError('إصدار QR متاح للمدير فقط.');
    }

    setBusy(true);
    setError('');
    setNotice('');

    const { data, error: e } = await supabase.rpc(
      'issue_student_qr',
      { p_student_id: student.id }
    );

    setBusy(false);

    if (e) {
      return setError('تعذر إصدار QR: ' + e.message);
    }

    setQrData(data);
    setSelected(student);
    setPage('student-qr');
  }

  async function processQR(token) {
    const { data, error: e } = await supabase.rpc(
      'process_student_qr',
      { p_token: token }
    );

    if (e) throw e;
    return data;
  }

  async function signOut() {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setPage('home');
  }

  const nav = [
    ['home', 'لوحة التحكم', LayoutDashboard],
    ['students', 'الطلاب', Users],
    ['teachers', 'المدرسون', GraduationCap],
    ['groups', 'المجموعات', BookOpen],
    ['scan', 'مسح QR', ScanLine]
  ];

  if (page === 'reset-password') {
    return (
      <div className="login-wrap">
        <div className="login-card">
          <div className="brand-mark">RP</div>
          <p className="eyebrow">ALROWAD PRO</p>
          <h1>تعيين كلمة مرور جديدة</h1>
          <p className="muted">اكتب كلمة المرور الجديدة لحسابك.</p>

          <form onSubmit={updatePassword}>
            <label>كلمة المرور الجديدة</label>
            <input
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              minLength="8"
              required
              placeholder="8 أحرف على الأقل"
            />

            <label>تأكيد كلمة المرور</label>
            <input
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              minLength="8"
              required
              placeholder="أعد كتابة كلمة المرور"
            />

            <button className="primary full" disabled={busy}>
              {busy ? 'جارٍ الحفظ...' : 'حفظ كلمة المرور'}
            </button>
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
          <p className="muted">سجّل الدخول بحساب الموظف المصرّح له.</p>

          <form onSubmit={signIn}>
            <label>البريد الإلكتروني</label>
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              placeholder="name@example.com"
            />

            <label>كلمة المرور</label>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              placeholder="••••••••"
            />

            <button className="primary full" disabled={busy}>
              {busy ? 'جارٍ الدخول...' : 'تسجيل الدخول'}
            </button>
          </form>

          <button
            type="button"
            className="text-btn"
            disabled={busy}
            onClick={sendResetEmail}
            style={{ marginTop: 14 }}
          >
            نسيت كلمة المرور؟ إرسال رابط استعادة
          </button>

          {error && <div className="alert error">{error}</div>}
          {notice && <div className="alert info">{notice}</div>}

          {!supabase && (
            <div className="alert info">
              يلزم ضبط متغيرات Supabase في Vercel.
            </div>
          )}

          <div className="secure">
            <ShieldCheck size={16} />
            لا تشارك كلمة المرور أو مفاتيح المشروع مع أي شخص.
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
          <div>
            <b>سنتر الرواد برو</b>
            <small>إدارة السنتر</small>
          </div>
          <button
            className="icon-btn mobile-close"
            onClick={() => setMobileOpen(false)}
          >
            <X />
          </button>
        </div>

        <div className="nav-label">القائمة الرئيسية</div>

        {nav.map(([id, label, Icon]) => (
          <button
            key={id}
            className={'nav-item ' + (page === id ? 'active' : '')}
            onClick={() => {
              setError('');
              setNotice('');
              setPage(id);
              setMobileOpen(false);
            }}
          >
            <Icon size={19} />
            {label}
          </button>
        ))}

        <div className="sidebar-bottom">
          <div className="user-mini">
            <UserRound />
            <div>
              <b>{profile?.full_name || session.user.email}</b>
              <small>
                {profile?.role === 'admin'
                  ? 'مدير السنتر'
                  : profile?.role === 'reception'
                    ? 'موظف استقبال'
                    : 'حساب مسجل'}
              </small>
            </div>
          </div>

          <button className="nav-item" onClick={signOut}>
            <LogOut size={19} />
            تسجيل الخروج
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button
            className="icon-btn menu-btn"
            onClick={() => setMobileOpen(true)}
          >
            <Menu />
          </button>

          <div>
            <b>{nav.find(n => n[0] === page)?.[1] || 'سنتر الرواد برو'}</b>
            <small>مرحباً بك في سنتر الرواد برو</small>
          </div>

          <button className="icon-btn" title="الإشعارات">
            <Bell />
          </button>
        </header>

        <div className="content">
          {error && <div className="alert error">{error}</div>}
          {notice && <div className="alert info">{notice}</div>}

          {page === 'home' && (
            <>
              <div className="welcome">
                <div>
                  <p className="eyebrow">لوحة الإدارة</p>
                  <h1>كل تفاصيل السنتر في مكان واحد</h1>
                  <p>تابع الطلاب والحضور والمجموعات من لوحة واحدة.</p>
                </div>
                <div className="welcome-icon">
                  <LayoutDashboard size={42} />
                </div>
              </div>

              <div className="stats">
                <Stat icon={Users} title="الطلاب" value="—" hint="افتح شاشة الطلاب لعرض البيانات" />
                <Stat icon={GraduationCap} title="المدرسون" value="—" hint="افتح شاشة المدرسين لعرض البيانات" />
                <Stat icon={CalendarDays} title="الحصص اليوم" value="—" hint="بيانات الجدول تحتاج شاشة الجدول" />
                <Stat icon={ScanLine} title="الحضور" value="—" hint="سجلات الدخول والخروج" />
              </div>

              <div className="panel">
                <h2>الخطوات التالية</h2>
                <div className="steps">
                  <div><b>01</b><span>إضافة الطلاب وربط أولياء الأمور</span></div>
                  <div><b>02</b><span>إصدار QR خاص بكل طالب</span></div>
                  <div><b>03</b><span>تفعيل مسح الحضور والانصراف</span></div>
                  <div><b>04</b><span>ربط إشعارات WhatsApp</span></div>
                </div>
              </div>
            </>
          )}

          {page === 'students' && (
            <>
              <div className="section-head">
                <div>
                  <h1>الطلاب</h1>
                  <p>قائمة الطلاب المسجلين في قاعدة البيانات.</p>
                </div>
                <button className="secondary" onClick={loadStudents} disabled={busy}>
                  <RefreshCw size={16} /> تحديث
                </button>
              </div>

              {profile?.role === 'admin' && (
                <div style={{ margin: '16px 0' }}>
                  <button
                    className="primary"
                    type="button"
                    onClick={() => {
                      setShowStudentForm(v => !v);
                      setError('');
                      setNotice('');
                    }}
                  >
                    {showStudentForm ? 'إغلاق نموذج الإضافة' : '＋ إضافة طالب جديد'}
                  </button>
                </div>
              )}

              {showStudentForm && (
                <div className="panel" style={{ marginBottom: 18 }}>
                  <h2>إضافة طالب وربطه بولي الأمر</h2>

                  <form onSubmit={addStudent} style={{ display: 'grid', gap: 12 }}>
                    <label>
                      كود الطالب
                      <input
                        required
                        value={studentForm.student_code}
                        onChange={e => setStudentForm(v => ({
                          ...v,
                          student_code: e.target.value
                        }))}
                        placeholder="مثال: ST-001"
                      />
                    </label>

                    <label>
                      اسم الطالب
                      <input
                        required
                        value={studentForm.full_name}
                        onChange={e => setStudentForm(v => ({
                          ...v,
                          full_name: e.target.value
                        }))}
                        placeholder="الاسم بالكامل"
                      />
                    </label>

                    <label>
                      الصف الدراسي
                      <input
                        required
                        value={studentForm.grade}
                        onChange={e => setStudentForm(v => ({
                          ...v,
                          grade: e.target.value
                        }))}
                        placeholder="مثال: الصف الأول الإعدادي"
                      />
                    </label>

                    <label>
                      اسم ولي الأمر
                      <input
                        required
                        value={studentForm.guardian_name}
                        onChange={e => setStudentForm(v => ({
                          ...v,
                          guardian_name: e.target.value
                        }))}
                        placeholder="اسم ولي الأمر"
                      />
                    </label>

                    <label>
                      رقم واتساب ولي الأمر
                      <input
                        required
                        type="tel"
                        value={studentForm.guardian_whatsapp}
                        onChange={e => setStudentForm(v => ({
                          ...v,
                          guardian_whatsapp: e.target.value
                        }))}
                        placeholder="مثال: 2010xxxxxxxx"
                      />
                    </label>

                    <button className="primary full" disabled={busy}>
                      {busy ? 'جارٍ الحفظ...' : 'حفظ الطالب وولي الأمر'}
                    </button>
                  </form>

                  <p className="muted" style={{ marginTop: 10 }}>
                    سيتم حفظ الطالب وولي الأمر وربطهما في عملية واحدة.
                    إرسال واتساب غير مفعّل بعد.
                  </p>
                </div>
              )}

              {editingStudent && (
                <div className="panel" style={{ marginBottom: 18 }}>
                  <h2>تعديل بيانات الطالب</h2>

                  <form onSubmit={saveStudentEdit} style={{ display: 'grid', gap: 12 }}>
                    <label>
                      كود الطالب
                      <input
                        required
                        value={editForm.student_code}
                        onChange={e => setEditForm(v => ({
                          ...v,
                          student_code: e.target.value
                        }))}
                      />
                    </label>

                    <label>
                      اسم الطالب
                      <input
                        required
                        value={editForm.full_name}
                        onChange={e => setEditForm(v => ({
                          ...v,
                          full_name: e.target.value
                        }))}
                      />
                    </label>

                    <label>
                      الصف الدراسي
                      <input
                        value={editForm.grade}
                        onChange={e => setEditForm(v => ({
                          ...v,
                          grade: e.target.value
                        }))}
                      />
                    </label>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button className="primary" disabled={busy}>
                        حفظ التعديلات
                      </button>
                      <button
                        type="button"
                        className="secondary"
                        onClick={() => setEditingStudent(null)}
                      >
                        إلغاء
                      </button>
                    </div>
                  </form>
                </div>
              )}

              <div className="toolbar">
                <div className="search">
                  <Search size={18} />
                  <input
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    placeholder="ابحث باسم الطالب أو الكود"
                  />
                </div>
                <span className="count">{students.length} طالب</span>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>كود الطالب</th>
                      <th>اسم الطالب</th>
                      <th>الصف</th>
                      <th>الحالة</th>
                      <th>QR</th>
                      {profile?.role === 'admin' && <th>الإجراءات</th>}
                    </tr>
                  </thead>

                  <tbody>
                    {students
                      .filter(s =>
                        (s.full_name || '').includes(query) ||
                        (s.student_code || '').includes(query)
                      )
                      .map(s => (
                        <tr key={s.id}>
                          <td>{s.student_code || '—'}</td>
                          <td>{s.full_name}</td>
                          <td>{s.grade || '—'}</td>
                          <td>
                            <span className={s.active ? 'pill green' : 'pill gray'}>
                              {s.active ? 'نشط' : 'غير نشط'}
                            </span>
                          </td>
                          <td>
                            <button
                              className="text-btn"
                              disabled={!s.active || busy || profile?.role !== 'admin'}
                              onClick={() => issueQR(s)}
                            >
                              إصدار QR
                            </button>
                          </td>

                          {profile?.role === 'admin' && (
                            <td>
                              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                <button
                                  className="text-btn"
                                  disabled={busy}
                                  onClick={() => startEditStudent(s)}
                                >
                                  تعديل
                                </button>

                                <button
                                  className="text-btn"
                                  disabled={busy}
                                  onClick={() => toggleStudentActive(s)}
                                >
                                  {s.active ? 'إيقاف' : 'تفعيل'}
                                </button>

                                <button
                                  className="text-btn"
                                  disabled={busy}
                                  onClick={() => deleteStudent(s)}
                                >
                                  حذف نهائي
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}

                    {!students.length && (
                      <tr>
                        <td colSpan={profile?.role === 'admin' ? 6 : 5} className="empty">
                          لا توجد بيانات أو لا توجد صلاحية قراءة الطلاب.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {page === 'teachers' && (
            <>
              <div className="section-head">
                <div>
                  <h1>المدرسون</h1>
                  <p>قائمة المدرسين المسجلين.</p>
                </div>
                <button className="secondary" onClick={loadTeachers} disabled={busy}>
                  <RefreshCw size={16} /> تحديث
                </button>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>الاسم</th>
                      <th>المادة</th>
                      <th>الهاتف</th>
                      <th>الحالة</th>
                    </tr>
                  </thead>
                  <tbody>
                    {teachers.map(t => (
                      <tr key={t.id}>
                        <td>{t.full_name}</td>
                        <td>{t.subject || '—'}</td>
                        <td>{t.phone || '—'}</td>
                        <td>{t.active ? 'نشط' : 'غير نشط'}</td>
                      </tr>
                    ))}
                    {!teachers.length && (
                      <tr>
                        <td colSpan="4" className="empty">
                          لا توجد بيانات أو لا توجد صلاحية قراءة.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {page === 'groups' && (
            <>
              <div className="section-head">
                <div>
                  <h1>المجموعات</h1>
                  <p>المجموعات الدراسية المسجلة.</p>
                </div>
                <button className="secondary" onClick={loadGroups} disabled={busy}>
                  <RefreshCw size={16} /> تحديث
                </button>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>المجموعة</th>
                      <th>المدرس</th>
                      <th>الصف</th>
                      <th>القاعة</th>
                      <th>الحالة</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groups.map(g => (
                      <tr key={g.id}>
                        <td>{g.group_name}</td>
                        <td>{g.teachers?.full_name || '—'}</td>
                        <td>{g.grade || '—'}</td>
                        <td>{g.room || '—'}</td>
                        <td>{g.active ? 'نشطة' : 'غير نشطة'}</td>
                      </tr>
                    ))}
                    {!groups.length && (
                      <tr>
                        <td colSpan="5" className="empty">
                          لا توجد بيانات أو لا توجد صلاحية قراءة.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {page === 'student-qr' && (
            <>
              <div className="section-head">
                <div>
                  <h1>بطاقة الطالب</h1>
                  <p>رمز QR خاص بهذا الطالب.</p>
                </div>
                <button className="secondary" onClick={() => setPage('students')}>
                  العودة للطلاب
                </button>
              </div>

              <div className="qr-card">
                <h2>{selected?.full_name}</h2>
                <p>{selected?.student_code} · {selected?.grade || '—'}</p>
                <QRCodeCanvas value={qrData} />

                <div className="alert info">
                  احتفظ بالرمز وأرسله للطالب وولي الأمر عبر قناة آمنة.
                  الرمز الخام يظهر عند إصداره فقط.
                </div>

                <button
                  className="secondary"
                  onClick={() => navigator.clipboard?.writeText(qrData)}
                >
                  <Copy size={16} /> نسخ الرمز
                </button>
              </div>
            </>
          )}

          {page === 'scan' && <Scanner onScan={processQR} />}
        </div>
      </main>
    </div>
  );
}

function Stat({ icon: Icon, title, value, hint }) {
  return (
    <div className="stat">
      <div className="stat-icon"><Icon /></div>
      <div>
        <small>{title}</small>
        <strong>{value}</strong>
        <p>{hint}</p>
      </div>
    </div>
  );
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
            setErr('تعذر تسجيل الحضور: ' + (e?.message || 'خطأ غير معروف'));
          } finally {
            processing.current = false;
          }
        },
        () => {}
      );

      setRunning(true);
    } catch {
      setErr(
        'تعذر تشغيل الكاميرا. اسمح للمتصفح باستخدام الكاميرا وتأكد من فتح الموقع عبر HTTPS.'
      );
    }
  }

  async function stop() {
    if (scanner.current) {
      try {
        await scanner.current.stop();
      } catch {}
      scanner.current = null;
    }

    setRunning(false);
  }

  return (
    <>
      <div className="section-head">
        <div>
          <h1>مسح QR</h1>
          <p>امسح بطاقة الطالب لتسجيل الدخول أو الخروج.</p>
        </div>
      </div>

      <div className="scanner-card">
        <div id="qr-reader" />

        <button className="primary" onClick={running ? stop : start}>
          {running ? 'إيقاف الكاميرا' : 'تشغيل الكاميرا'}
        </button>

        {result && (
          <div className="alert info">
            تم تسجيل {result.event === 'entry' ? 'دخول' : 'خروج'} الطالب:
            <b>{result.student_name}</b>
          </div>
        )}

        {err && <div className="alert error">{err}</div>}
      </div>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
