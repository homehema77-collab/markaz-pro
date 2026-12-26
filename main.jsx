import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import { Html5Qrcode } from 'html5-qrcode';
import QRCode from 'qrcode';
import * as XLSX from 'xlsx';
import {
  Users, GraduationCap, BookOpen, ScanLine, LogOut, LayoutDashboard,
  Search, RefreshCw, ShieldCheck, Menu, X, Bell, UserRound, CalendarDays,
  Wallet, Copy, UserPlus, Download, History, UserCheck,
  FileSpreadsheet, Eye, EyeOff, Trash2, Pencil, Power
} from 'lucide-react';
import './style.css';

const url = import.meta.env.VITE_SUPABASE_URL;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = url && anon ? createClient(url, anon) : null;

const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

const emptyStudent = {
  student_code: '', full_name: '', stage: '', grade: '', phone: '', monthly_fee: '',
  guardian_name: '', guardian_whatsapp: ''
};
const emptyTeacher = { full_name: '', subject: '', phone: '', active: true };
const emptyGroup = { group_name: '', grade: '', room: '', teacher_id: '', active: true };
const emptySchedule = {
  group_id: '', day_of_week: '1', starts_at: '16:00', ends_at: '17:00', active: true
};

function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [profileReady, setProfileReady] = useState(false);
  const [page, setPage] = useState('home');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [enrollmentForm, setEnrollmentForm] = useState({ student_id: '', group_id: '' });
  const [schedules, setSchedules] = useState([]);
  const [classSessions, setClassSessions] = useState([]);
  const [classAttendance, setClassAttendance] = useState([]);
  const [selectedSession, setSelectedSession] = useState('');
  const [sessionForm, setSessionForm] = useState({ schedule_id: '', session_date: new Date().toISOString().slice(0, 10) });
  const [charges, setCharges] = useState([]);
  const [payments, setPayments] = useState([]);
  const [paymentAllocations, setPaymentAllocations] = useState([]);
  const [allocationForm, setAllocationForm] = useState({ payment_id: '', charge_id: '', amount: '' });
  const [billingMonth, setBillingMonth] = useState(new Date().toISOString().slice(0,7));
  const [billingCount, setBillingCount] = useState('1');
  const [visits, setVisits] = useState([]);
  const [visitsFrom, setVisitsFrom] = useState('');
  const [visitsTo, setVisitsTo] = useState('');
  const [selectedVisitStudents, setSelectedVisitStudents] = useState([]);
  const [visitMessageQueue, setVisitMessageQueue] = useState([]);
  const [visitMessageCurrent, setVisitMessageCurrent] = useState('');
  const [reportAttendance, setReportAttendance] = useState([]);
  const [staff, setStaff] = useState([]);
  const [query, setQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [form, setForm] = useState(null);
  const [editing, setEditing] = useState(null);
  const [studentForm, setStudentForm] = useState(emptyStudent);
  const [selected, setSelected] = useState(null);
  const [qrData, setQrData] = useState('');
  const [paymentForm, setPaymentForm] = useState({ student_id: '', amount: '', notes: '' });
  const [chargeForm, setChargeForm] = useState({ student_id: '', charge_type: 'اشتراك شهري', amount: '', due_date: new Date().toISOString().slice(0, 10), status: 'unpaid' });
  const [staffForm, setStaffForm] = useState({ full_name: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [importPreview, setImportPreview] = useState([]);
  const [importErrors, setImportErrors] = useState([]);
  const [scanResult, setScanResult] = useState(null);
  const [manualStudentQuery, setManualStudentQuery] = useState('');
  const [manualVisitResult, setManualVisitResult] = useState(null);
  const [showPresentStudents, setShowPresentStudents] = useState(false);
  const [dashboardDetail, setDashboardDetail] = useState('');
  const [directoryView, setDirectoryView] = useState('today');
  const [directoryDay, setDirectoryDay] = useState(String(new Date().getDay()));
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [bulkRecipients, setBulkRecipients] = useState({});
  const [bulkQueue, setBulkQueue] = useState([]);
  const [bulkCurrent, setBulkCurrent] = useState(null);

  const admin = profile?.role === 'admin';
  const reception = profile?.role === 'reception';
  const todayDay = String(new Date().getDay());
  const selectedDirectoryDay = directoryView === 'today' ? todayDay : directoryDay;
  const visibleSchedules = schedules.filter(sc => sc.active && String(sc.day_of_week) === selectedDirectoryDay && sc.teaching_groups?.active !== false);
  const visibleGroupIds = new Set(visibleSchedules.map(sc => sc.group_id));
  const visibleTeacherIds = new Set(visibleSchedules.map(sc => sc.teaching_groups?.teacher_id).filter(Boolean));
  const listedGroups = directoryView === 'all' ? groups : groups.filter(g => visibleGroupIds.has(g.id));
  const listedTeachers = directoryView === 'all' ? teachers : teachers.filter(t => visibleTeacherIds.has(t.id));
  const directoryControls = <>
    <div className="toolbar-actions" style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center',margin:'12px 0'}}>
      <button type="button" className={directoryView === 'today' ? 'primary' : 'secondary'} onClick={() => setDirectoryView('today')}>اليوم</button>
      <button type="button" className={directoryView === 'all' ? 'primary' : 'secondary'} onClick={() => setDirectoryView('all')}>الكل</button>
      <label style={{display:'flex',gap:6,alignItems:'center'}}>عرض يوم:
        <select value={directoryDay} onChange={e => {setDirectoryDay(e.target.value);setDirectoryView('day');}}>
          {days.map((d,i)=><option key={i} value={String(i)}>{d}</option>)}
        </select>
      </label>
    </div>
    <p className="muted">{directoryView === 'today' ? 'عرض حصص اليوم حسب الجدول الأسبوعي.' : directoryView === 'all' ? 'عرض جميع السجلات.' : 'عرض الحصص في يوم ' + days[Number(directoryDay)] + '.'}</p>
  </>;

  const nav = [
    ['home', 'لوحة التحكم', LayoutDashboard],
    ['students', 'الطلاب', Users],
    ['teachers', 'المدرسون', GraduationCap],
    ['groups', 'المجموعات', BookOpen],
    ['enrollments', 'اشتراكات الطلاب', UserCheck],
    ['schedules', 'الجداول', CalendarDays],
    ['classes', 'الحصص والحضور', CalendarDays],
    ['scan', 'مسح QR', ScanLine],
    ['visits', 'سجل الزيارات', History],
    ['staff', 'موظفات الاستقبال', UserPlus],
    ['finance', 'الحسابات', Wallet],
    ['reports', 'التقارير والتصدير', FileSpreadsheet]
  ];

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    supabase.auth.getSession().then(({ data, error: e }) => {
      if (!alive) return;
      if (e) setError(e.message);
      setSession(data?.session || null);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, next) => {
      if (!alive) return;
      setSession(next);
      if (event === 'PASSWORD_RECOVERY') setPage('reset-password');
      if (event === 'SIGNED_OUT') {
        setProfile(null);
        setProfileReady(false);
        setPage('home');
      }
    });
    return () => {
      alive = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session) {
      setProfile(null);
      setProfileReady(false);
      return;
    }
    loadProfile();
  }, [session]);

  useEffect(() => {
    if (!session || !profileReady || !profile) return;
    if (reception && page !== 'scan') {
      setPage('scan');
      return;
    }
    loadPageData();
  }, [session, profileReady, profile, page]);

  async function loadProfile() {
    setProfileReady(false);
    const { data, error: e } = await supabase.from('staff_profiles')
      .select('user_id,full_name,role,active')
      .eq('user_id', session.user.id).maybeSingle();

    if (e) {
      setError('تعذر تحميل الصلاحيات: ' + e.message);
      await supabase.auth.signOut();
      return;
    }
    if (!data?.active || !['admin', 'reception'].includes(data.role)) {
      setError('الحساب غير مفعّل أو لا يملك صلاحية الدخول.');
      await supabase.auth.signOut();
      return;
    }
    setProfile(data);
    setProfileReady(true);
    if (data.role === 'reception') setPage('scan');
  }

  async function loadPageData() {
    if (page === 'home') {
      await Promise.all([loadStudents(false), loadTeachers(false), loadGroups(false), loadSchedules(false), loadVisits(false)]);
    }
    if (page === 'students') await loadStudents();
    if (page === 'teachers') await Promise.all([loadTeachers(), loadSchedules(false), loadGroups(false)]);
    if (page === 'groups') await Promise.all([loadGroups(), loadTeachers(false), loadSchedules(false)]);
    if (page === 'enrollments') await Promise.all([loadEnrollments(), loadStudents(false), loadGroups(false)]);
    if (page === 'schedules') await Promise.all([loadSchedules(), loadGroups(false)]);
    if (page === 'classes') await Promise.all([loadClassSessions(), loadSchedules(false), loadEnrollments(false)]);
    if (page === 'finance') await Promise.all([loadFinance(), loadStudents(false)]);
    if (page === 'reports') await Promise.all([loadStudents(false), loadVisits(false), loadFinance(), loadReportAttendance()]);
    if (page === 'visits') await loadVisits();
    if (page === 'staff') await loadStaff();
  }

  async function loadStudents(show = true) {
    if (show) setBusy(true);
    const { data, error: e } = await supabase.from('students')
      .select('id,student_code,full_name,stage,grade,phone,monthly_fee,active,created_at')
      .order('full_name');
    if (e) setError('تعذر تحميل الطلاب: ' + e.message);
    else setStudents(data || []);
    if (show) setBusy(false);
  }

  async function loadTeachers(show = true) {
    if (show) setBusy(true);
    const { data, error: e } = await supabase.from('teachers').select('*').order('full_name');
    if (e) setError('تعذر تحميل المدرسين: ' + e.message);
    else setTeachers(data || []);
    if (show) setBusy(false);
  }

  async function loadGroups(show = true) {
    if (show) setBusy(true);
    const { data, error: e } = await supabase.from('teaching_groups')
      .select('id,group_name,grade,room,active,teacher_id,teachers(full_name)')
      .order('group_name');
    if (e) setError('تعذر تحميل المجموعات: ' + e.message);
    else setGroups(data || []);
    if (show) setBusy(false);
  }

  async function loadEnrollments(show = true) {
    if (show) setBusy(true);
    const { data, error: e } = await supabase.from('enrollments')
      .select('student_id,group_id,enrolled_at,active,students(full_name,student_code),teaching_groups(group_name)')
      .order('enrolled_at', { ascending: false });
    if (e) setError('تعذر تحميل اشتراكات الطلاب: ' + e.message);
    else setEnrollments(data || []);
    if (show) setBusy(false);
  }

  async function addEnrollment(e) {
    e.preventDefault();
    if (!admin) return;
    if (!enrollmentForm.student_id || !enrollmentForm.group_id) return setError('اختر الطالب والمجموعة.');
    setBusy(true);
    const { error: e2 } = await supabase.from('enrollments').upsert({
      student_id: enrollmentForm.student_id,
      group_id: enrollmentForm.group_id,
      enrolled_at: new Date().toISOString().slice(0, 10),
      active: true
    }, { onConflict: 'student_id,group_id' });
    setBusy(false);
    if (e2) return setError('تعذر ربط الطالب بالمجموعة: ' + e2.message);
    setEnrollmentForm({ student_id: '', group_id: '' });
    setNotice('تم تسجيل اشتراك الطالب في المجموعة.');
    await loadEnrollments(false);
  }

  async function toggleEnrollment(row) {
    if (!admin) return;
    setBusy(true);
    const { error: e } = await supabase.from('enrollments')
      .update({ active: !row.active })
      .eq('student_id', row.student_id).eq('group_id', row.group_id);
    setBusy(false);
    if (e) return setError('تعذر تحديث الاشتراك: ' + e.message);
    setNotice(row.active ? 'تم إيقاف الاشتراك.' : 'تم تفعيل الاشتراك.');
    await loadEnrollments(false);
  }

  async function loadSchedules(show = true) {
    if (show) setBusy(true);
    const { data, error: e } = await supabase.from('schedules')
      .select('id,group_id,day_of_week,starts_at,ends_at,active,teaching_groups(group_name,teacher_id,active,teachers(full_name))')
      .order('day_of_week').order('starts_at');
    if (e) setError('تعذر تحميل الجداول: ' + e.message);
    else setSchedules(data || []);
    if (show) setBusy(false);
  }

  async function loadClassSessions(show = true) {
    if (show) setBusy(true);
    const { data, error: e } = await supabase.from('class_sessions')
      .select('id,schedule_id,session_date,starts_at,ends_at,status,schedules(id,group_id,day_of_week,starts_at,ends_at,teaching_groups(group_name))')
      .order('session_date', { ascending: false }).limit(200);
    if (e) setError('تعذر تحميل الحصص: ' + e.message);
    else {
      setClassSessions(data || []);
      if (selectedSession && !(data || []).some(x => x.id === selectedSession)) setSelectedSession('');
    }
    if (show) setBusy(false);
  }

  async function createClassSession(e) {
    e.preventDefault();
    if (!admin) return;
    const schedule = schedules.find(x => x.id === sessionForm.schedule_id);
    if (!schedule || !sessionForm.session_date) return setError('اختر جدول المجموعة وتاريخ الحصة.');
    const selectedDay = new Date(`${sessionForm.session_date}T12:00:00`).getDay();
    if (selectedDay !== Number(schedule.day_of_week)) return setError(`تاريخ الحصة لا يطابق يوم الجدول ( ${days[schedule.day_of_week]} ).`);
    const starts = new Date(`${sessionForm.session_date}T${String(schedule.starts_at).slice(0, 8)}`);
    const ends = new Date(`${sessionForm.session_date}T${String(schedule.ends_at).slice(0, 8)}`);
    if (!Number.isFinite(starts.getTime()) || !Number.isFinite(ends.getTime()) || ends <= starts) {
      return setError('وقت نهاية الحصة يجب أن يكون بعد وقت بدايتها.');
    }
    setBusy(true);
    const { error: e2 } = await supabase.from('class_sessions').insert({
      schedule_id: schedule.id,
      session_date: sessionForm.session_date,
      starts_at: starts.toISOString(),
      ends_at: ends.toISOString(),
      status: 'scheduled'
    });
    setBusy(false);
    if (e2) return setError('تعذر إنشاء الحصة: ' + e2.message);
    setNotice('تم إنشاء الحصة.');
    await loadClassSessions(false);
  }

  async function loadClassAttendance(sessionId) {
    setSelectedSession(sessionId);
    setClassAttendance([]);
    if (!sessionId) return;
    setBusy(true);
    const { data, error: e } = await supabase.from('class_attendance')
      .select('id,session_id,student_id,status,recorded_at,students(full_name,student_code)')
      .eq('session_id', sessionId).order('recorded_at', { ascending: false });
    setBusy(false);
    if (e) return setError('تعذر تحميل حضور الحصة: ' + e.message);
    setClassAttendance(data || []);
  }

  async function setClassAttendanceStatus(studentId, status) {
    if (!admin || !selectedSession) return;
    setBusy(true);
    const { error: e } = await supabase.from('class_attendance').upsert({
      session_id: selectedSession,
      student_id: studentId,
      status,
      recorded_at: new Date().toISOString()
    }, { onConflict: 'session_id,student_id' });
    setBusy(false);
    if (e) return setError('تعذر تسجيل الحضور: ' + e.message);
    setNotice(status === 'present' ? 'تم تسجيل حضور الطالب.' : 'تم تسجيل غياب الطالب.');
    await loadClassAttendance(selectedSession);
  }

  async function loadFinance() {
    setBusy(true);
    const [c, p, allocations] = await Promise.all([
      supabase.from('student_charges')
        .select('id,student_id,amount,due_date,status,charge_type,billing_month,students(full_name)')
        .order('due_date', { ascending: false }),
      supabase.from('student_payments')
        .select('id,student_id,amount,paid_at,notes,students(full_name)')
        .order('paid_at', { ascending: false }),
      supabase.from('payment_allocations').select('id,payment_id,charge_id,amount')
    ]);
    if (c.error) setError('تعذر تحميل المستحقات: ' + c.error.message);
    else setCharges(c.data || []);
    if (p.error) setError('تعذر تحميل المدفوعات: ' + p.error.message);
    else setPayments(p.data || []);
    if (allocations.error) setError('تعذر تحميل توزيع المدفوعات: ' + allocations.error.message);
    else setPaymentAllocations(allocations.data || []);
    setBusy(false);
  }

  async function loadReportAttendance() {
    const { data, error: e } = await supabase.from('class_attendance')
      .select('id,session_id,student_id,status,recorded_at,students(full_name,student_code),class_sessions(session_date,schedules(teaching_groups(group_name)))')
      .order('recorded_at', { ascending: false }).limit(5000);
    if (e) setError('تعذر تحميل تقرير الحضور: ' + e.message);
    else setReportAttendance(data || []);
  }

  function exportReports() {
    const wb = XLSX.utils.book_new();
    const attendanceRows = reportAttendance.map(r => ({
      'اسم الطالب': r.students?.full_name || '',
      'كود الطالب': r.students?.student_code || '',
      'المجموعة': r.class_sessions?.schedules?.teaching_groups?.group_name || '',
      'تاريخ الحصة': r.class_sessions?.session_date || '',
      'الحالة': r.status === 'present' ? 'حاضر' : r.status === 'absent' ? 'غائب' : r.status,
      'وقت التسجيل': r.recorded_at || ''
    }));
    const visitRows = visits.map(v => ({
      'اسم الطالب': v.students?.full_name || '',
      'كود الطالب': v.students?.student_code || '',
      'وقت الدخول': v.entry_at || '',
      'موظف الدخول': v.entry_staff_name || '',
      'وقت الخروج': v.exit_at || '',
      'موظف الخروج': v.exit_staff_name || '',
      'الحالة': v.exit_at ? 'غادر' : 'داخل السنتر'
    }));
    const chargeRows = charges.map(ch => {
      const paid = paymentAllocations.filter(a => a.charge_id === ch.id).reduce((s,a) => s + Number(a.amount),0);
      return {'الطالب': ch.students?.full_name || '', 'نوع المستحق': ch.charge_type || '', 'القيمة': Number(ch.amount), 'المسدد': paid, 'المتبقي': Math.max(0,Number(ch.amount)-paid), 'تاريخ الاستحقاق': ch.due_date || '', 'الحالة': ch.status || ''};
    });
    const paymentRows = payments.map(p => {
      const allocated = paymentAllocations.filter(a => a.payment_id === p.id).reduce((s,a) => s + Number(a.amount),0);
      return {'الطالب': p.students?.full_name || '', 'قيمة الدفعة': Number(p.amount), 'الموزع': allocated, 'غير الموزع': Math.max(0,Number(p.amount)-allocated), 'التاريخ': p.paid_at || '', 'ملاحظات': p.notes || ''};
    });
    const studentRows = students.map(s => ({'الكود':s.student_code,'الاسم':s.full_name,'المرحلة':s.stage || '', 'الصف':s.grade || '', 'الهاتف':s.phone || '', 'الحالة':s.active ? 'نشط' : 'متوقف'}));
    const sheets = [
      ['الطلاب',studentRows],['الزيارات',visitRows],['الحضور',attendanceRows],
      ['المستحقات',chargeRows],['المدفوعات',paymentRows]
    ];
    sheets.forEach(([name,rows]) => XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows),name));
    XLSX.writeFile(wb,`تقارير-سنتر-الرواد-${new Date().toISOString().slice(0,10)}.xlsx`);
  }

  async function loadVisits(show = true) {
    if (!admin) return;
    if (show) setBusy(true);
    let visitsQuery = supabase.from('visits')
      .select('id,student_id,entry_at,exit_at,entry_staff,exit_staff,students(full_name,student_code)')
      .order('entry_at', { ascending: false });
    const localToday = new Date();
    const todayStart = new Date(localToday.getFullYear(), localToday.getMonth(), localToday.getDate());
    const tomorrowStart = new Date(localToday.getFullYear(), localToday.getMonth(), localToday.getDate() + 1);
    if (visitsFrom) visitsQuery = visitsQuery.gte('entry_at', new Date(visitsFrom + 'T00:00:00').toISOString());
    else if (page === 'home') visitsQuery = visitsQuery.gte('entry_at', todayStart.toISOString());
    if (visitsTo) {
      const endDate = new Date(visitsTo + 'T00:00:00');
      endDate.setDate(endDate.getDate() + 1);
      visitsQuery = visitsQuery.lt('entry_at', endDate.toISOString());
    } else if (!visitsFrom && page === 'home') visitsQuery = visitsQuery.lt('entry_at', tomorrowStart.toISOString());
    if (!visitsFrom && !visitsTo && page !== 'home') visitsQuery = visitsQuery.limit(500);
    const { data, error: e } = await visitsQuery;
    if (e) {
      setError('تعذر تحميل سجل الزيارات: ' + e.message);
    } else {
      const staffIds = [...new Set((data || []).flatMap(v => [v.entry_staff, v.exit_staff]).filter(Boolean))];
      let staffNames = {};
      if (staffIds.length) {
        for (let i = 0; i < staffIds.length; i += 100) {
          const batch = staffIds.slice(i, i + 100);
          const { data: staffRows, error: staffError } = await supabase
            .from('staff_profiles').select('user_id,full_name').in('user_id', batch);
          if (staffError) {
            setError('تعذر تحميل أسماء الموظفين: ' + staffError.message);
            break;
          }
          (staffRows || []).forEach(member => { staffNames[member.user_id] = member.full_name; });
        }
      }
      setVisits((data || []).map(v => ({
        ...v,
        entry_staff_name: staffNames[v.entry_staff] || '—',
        exit_staff_name: staffNames[v.exit_staff] || '—'
      })));
    }
    if (show) setBusy(false);
  }

  function exportVisitReport() {
    const rows = visits.filter(v =>
      (!query || (v.students?.full_name || '').includes(query) || (v.students?.student_code || '').includes(query))
    );
    const reportRows = rows.map(v => ({
      'اسم الطالب': v.students?.full_name || '',
      'كود الطالب': v.students?.student_code || '',
      'وقت الدخول': v.entry_at || '',
      'موظف الدخول': v.entry_staff_name || '',
      'وقت الخروج': v.exit_at || '',
      'موظف الخروج': v.exit_staff_name || '',
      'الحالة': v.exit_at ? 'غادر' : 'داخل السنتر'
    }));
    const wb = XLSX.utils.book_new();
    const summary = [{
      'من تاريخ': visitsFrom || 'آخر 500 زيارة',
      'إلى تاريخ': visitsTo || '—',
      'عدد مرات الدخول': rows.length,
      'ما زالوا داخل السنتر': rows.filter(v => !v.exit_at).length,
      'غادروا السنتر': rows.filter(v => !!v.exit_at).length
    }];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summary), 'ملخص اليوم');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(reportRows), 'تفاصيل الزيارات');
    XLSX.writeFile(wb, `تقرير-زيارات-السنتر-${visitsFrom || 'الأحدث'}-${visitsTo || visitsFrom || 'الآن'}.xlsx`);
  }

  async function loadStaff() {
    if (!admin) return;
    setBusy(true);
    const { data, error: e } = await supabase.from('staff_profiles')
      .select('user_id,full_name,role,active,created_at')
      .eq('role', 'reception').order('full_name');
    if (e) setError('تعذر تحميل الموظفات: ' + e.message);
    else setStaff(data || []);
    setBusy(false);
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
    setProfileReady(false);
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
    if (Object.values(p).some(v => !v)) return setError('أكمل البيانات المطلوبة.');

    setBusy(true);
    const { data, error: e2 } = await supabase.rpc('create_student_with_guardian', p);
    if (!e2 && data && (studentForm.stage || studentForm.phone)) {
      const { error: updateError } = await supabase.from('students').update({
        stage: studentForm.stage || null,
        phone: studentForm.phone || null
      }).eq('id', data);
      if (updateError) {
        setBusy(false);
        return setError('تم إنشاء الطالب لكن تعذر حفظ المرحلة أو الهاتف: ' + updateError.message);
      }
    }
    setBusy(false);
    if (e2) return setError(e2.message);
    setStudentForm(emptyStudent);
    setForm(null);
    setNotice('تمت إضافة الطالب وربطه بولي الأمر.');
    loadStudents(false);
  }

  async function saveEntity(e, table, fields, label, reload) {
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
    await reload(false);
  }

  function beginAdd(defaults) {
    setEditing(null);
    setForm({ ...defaults });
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
    const { error: e } = await supabase.from(table)
      .update({ active: !item.active }).eq('id', item.id);
    if (e) setError('تعذر تغيير الحالة: ' + e.message);
    else {
      setNotice(item.active ? 'تم الإيقاف مع الاحتفاظ بالبيانات.' : 'تمت إعادة التفعيل.');
      await reload(false);
    }
  }

  async function deleteRow(table, item, label, reload) {
    if (!admin) return setError('الحذف للمدير فقط.');
    const name = item.group_name || item.full_name || item.id;
    if (!window.confirm(`تأكيد حذف ${label} "${name}" نهائيًا؟`)) return;
    setBusy(true);
    const { error: e } = await supabase.from(table).delete().eq('id', item.id);
    setBusy(false);
    if (e) {
      setError(`تعذر حذف ${label}. قد يكون مرتبطًا بسجلات أخرى: ${e.message}`);
    } else {
      setNotice(`تم حذف ${label} بنجاح.`);
      setForm(null);
      setEditing(null);
      await reload(false);
    }
  }

  async function deleteStudent(student) {
    if (!admin) return;
    if (!window.confirm(`تأكيد الحذف النهائي للطالب ${student.full_name}؟`)) return;
    setBusy(true);
    const { error: e } = await supabase.rpc('delete_student_permanently', {
      p_student_id: student.id
    });
    setBusy(false);
    if (e) setError('لم يتم الحذف: ' + e.message);
    else {
      setNotice('تم حذف الطالب.');
      loadStudents();
    }
  }

  async function prepareBulkQR(student) {
    const recipient = bulkRecipients[student.id] || 'guardian';
    const [{ data: token, error: qrError }, { data: links, error: guardianError }] = await Promise.all([
      supabase.rpc('issue_student_qr', { p_student_id: student.id }),
      supabase.from('student_guardians').select('is_primary,guardians(full_name,whatsapp_number)').eq('student_id', student.id)
    ]);
    if (qrError) throw qrError;
    if (guardianError) throw guardianError;
    const primary = (links || []).find(x => x.is_primary) || (links || [])[0];
    const number = recipient === 'student' ? student.phone : primary?.guardians?.whatsapp_number;
    if (!number) throw new Error(`لا يوجد رقم ${recipient === 'student' ? 'الطالب' : 'ولي الأمر'} للطالب ${student.full_name}`);
    const target = whatsappNumber(number);
    const message = `بطاقة QR الخاصة بالطالب ${student.full_name}.`;
    const dataUrl = await QRCode.toDataURL(token, { width: 600, margin: 2 });
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `QR-${student.student_code || student.id}.png`;
    a.click();
    window.open(`https://wa.me/${target}?text=${encodeURIComponent(message)}`, '_blank');
    setBulkCurrent({ name: student.full_name, recipient: recipient === 'student' ? 'الطالب' : 'ولي الأمر' });
  }

  async function startBulkQR() {
    const chosen = filteredStudents().filter(s => bulkRecipients[s.id + ':selected'] && s.active);
    if (!chosen.length) return setError('حدد طالبًا واحدًا على الأقل.');
    const invalid = chosen.find(s => {
      const recipient = bulkRecipients[s.id] || 'guardian';
      return recipient === 'student' ? !s.phone : !s._guardianPhone;
    });
    setBulkQueue(chosen);
    setBulkCurrent(null);
    setNotice(`تم تجهيز قائمة من ${chosen.length} طالب. اضغط تجهيز التالي لكل طالب لإرفاق QR وإرسال الرسالة يدويًا.`);
    await prepareBulkQR(chosen[0]);
    setBulkQueue(chosen.slice(1));
  }

  async function prepareNextBulkQR() {
    if (!bulkQueue.length) return;
    const [next, ...rest] = bulkQueue;
    try {
      await prepareBulkQR(next);
      setBulkQueue(rest);
    } catch (e) {
      setError('تعذر تجهيز QR: ' + (e?.message || 'خطأ'));
    }
  }

  async function openVisitMessage(studentId, whatsappTab) {
    try {
      const student = students.find(x => x.id === studentId) || visits.find(x => x.student_id === studentId)?.students;
      if (!student) throw new Error('بيانات الطالب غير موجودة.');
      const { data: links, error: guardianError } = await supabase.from('student_guardians')
        .select('is_primary,guardians(full_name,whatsapp_number)').eq('student_id', studentId);
      if (guardianError) throw guardianError;
      const guardian = (links || []).find(x => x.is_primary) || (links || [])[0];
      const phone = guardian?.guardians?.whatsapp_number;
      if (!phone) throw new Error('لا يوجد رقم واتساب لولي أمر ' + student.full_name);
      const studentVisits = visits.filter(v => v.student_id === studentId);
      const latest = studentVisits[0];
      const dayLabel = visitsFrom || visitsTo ? (visitsFrom || 'بداية الفترة') + ' إلى ' + (visitsTo || 'اليوم') : new Date().toLocaleDateString('ar-EG');
      const lines = studentVisits.map(v => {
        const entry = v.entry_at ? new Date(v.entry_at).toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit'}) : '—';
        const exit = v.exit_at ? new Date(v.exit_at).toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit'}) : 'لم يسجل الخروج';
        return 'دخول: ' + entry + ' | خروج: ' + exit;
      });
      const message = 'ولي أمر الطالب ' + student.full_name + '\nسجل الدخول والخروج (' + dayLabel + '):\n' + (lines.length ? lines.join('\n') : 'لا توجد حركات مسجلة.') + '\nسنتر الرواد برو';
      whatsappTab.location.href = 'https://wa.me/' + whatsappNumber(phone) + '?text=' + encodeURIComponent(message);
      setVisitMessageCurrent(student.full_name);
      return true;
    } catch (e) {
      if (whatsappTab) whatsappTab.close();
      setError('تعذر تجهيز رسالة ولي الأمر: ' + (e?.message || 'خطأ'));
      return false;
    }
  }

  async function startVisitMessages() {
    const ids = [...new Set(selectedVisitStudents)];
    if (!ids.length) return setError('حدد طالبًا واحدًا على الأقل.');
    const tab = window.open('about:blank', '_blank');
    const [first, ...rest] = ids;
    setVisitMessageQueue(rest);
    await openVisitMessage(first, tab);
  }

  async function nextVisitMessage() {
    if (!visitMessageQueue.length) return;
    const tab = window.open('about:blank', '_blank');
    const [first, ...rest] = visitMessageQueue;
    setVisitMessageQueue(rest);
    await openVisitMessage(first, tab);
  }

  async function sendAttendanceRecord(student) {
    const whatsappTab = window.open('about:blank', '_blank');
    setBusy(true);
    try {
      const [{ data: records, error: visitError }, { data: links, error: guardianError }] = await Promise.all([
        supabase.from('visits')
          .select('id,entry_at,exit_at')
          .eq('student_id', student.id)
          .order('entry_at', { ascending: false })
          .limit(5000),
        supabase.from('student_guardians')
          .select('is_primary,guardians(full_name,whatsapp_number)')
          .eq('student_id', student.id)
      ]);
      if (visitError) throw visitError;
      if (guardianError) throw guardianError;
      const guardian = (links || []).find(x => x.is_primary) || (links || [])[0];
      const phone = guardian?.guardians?.whatsapp_number;
      if (!phone) throw new Error('لا يوجد رقم واتساب مسجل لولي الأمر.');
      const rows = records || [];
      const reportRows = rows.map(x => ({
        'تاريخ الدخول': x.entry_at ? new Date(x.entry_at).toLocaleString('ar-EG') : '',
        'تاريخ الخروج': x.exit_at ? new Date(x.exit_at).toLocaleString('ar-EG') : 'لم يسجل خروج بعد',
        'الحالة': x.exit_at ? 'انصرف' : 'داخل السنتر'
      }));
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(reportRows.length ? reportRows : [{'ملاحظة':'لا توجد حركات دخول أو خروج مسجلة.'}]), 'سجل الدخول والخروج');
      const fileName = 'سجل-دخول-وخروج-' + (student.student_code || student.full_name).replace(/[^\u0600-\u06FF\w-]/g, '-') + '.xlsx';
      XLSX.writeFile(wb, fileName);
      const target = whatsappNumber(phone);
      const today = new Date().toLocaleDateString('en-CA');
      const todayRows = rows.filter(x => x.entry_at && new Date(x.entry_at).toLocaleDateString('en-CA') === today);
      const latest = todayRows[0];
      const message = `السيد/ة ولي أمر الطالب ${student.full_name}،\nسجل الدخول والخروج المسجل اليوم: ${latest ? 'الدخول ' + new Date(latest.entry_at).toLocaleTimeString('ar-EG', {hour:'2-digit',minute:'2-digit'}) + (latest.exit_at ? ' — الخروج ' + new Date(latest.exit_at).toLocaleTimeString('ar-EG', {hour:'2-digit',minute:'2-digit'}) : ' — لم يتم تسجيل الخروج بعد') : 'لا توجد حركة مسجلة اليوم'}.\nعدد الزيارات المسجلة في الملف: ${rows.length}.\nأرفق ملف Excel للاطلاع على السجل التفصيلي.`;
      if (whatsappTab) whatsappTab.location.href = `https://wa.me/${target}?text=${encodeURIComponent(message)}`;
      setNotice('تم تنزيل سجل الدخول والخروج وفتح محادثة ولي الأمر. أرفق الملف يدويًا ثم اضغط إرسال.');
    } catch (e) {
      if (whatsappTab) whatsappTab.close();
      setError('تعذر تجهيز سجل الدخول والخروج: ' + (e?.message || 'خطأ غير معروف'));
    } finally {
      setBusy(false);
    }
  }

  async function issueQR(student) {
    if (!admin) return;
    setBusy(true);
    const [{ data, error: qrError }, { data: links, error: guardianError }] = await Promise.all([
      supabase.rpc('issue_student_qr', { p_student_id: student.id }),
      supabase.from('student_guardians')
        .select('is_primary,guardians(full_name,whatsapp_number)')
        .eq('student_id', student.id)
    ]);
    setBusy(false);
    if (qrError) return setError(qrError.message);
    if (guardianError) return setError('تم إنشاء QR لكن تعذر تحميل رقم ولي الأمر: ' + guardianError.message);
    const primary = (links || []).find(x => x.is_primary) || (links || [])[0];
    setQrData(data);
    setSelected({
      ...student,
      guardian_name: primary?.guardians?.full_name || '',
      guardian_whatsapp: primary?.guardians?.whatsapp_number || ''
    });
    setPage('student-qr');
  }

  function whatsappNumber(value) {
    let n = String(value || '').replace(/[^0-9]/g, '');
    if (n.startsWith('00')) n = n.slice(2);
    if (n.startsWith('0')) n = '2' + n;
    if (n.length === 10 && n.startsWith('1')) n = '20' + n;
    return n;
  }

  async function sendQRTo(number, recipient) {
    if (!qrData || !number) return setError('رقم الهاتف غير مسجل.');
    const target = whatsappNumber(number);
    if (!target) return setError('رقم الهاتف غير صالح.');
    const message = `بطاقة QR الخاصة بالطالب ${selected?.full_name || ''}.`;
    const chat = window.open(`https://wa.me/${target}?text=${encodeURIComponent(message)}`, '_blank');
    try {
      await downloadQR();
      setNotice(`تم فتح محادثة واتساب مباشرة مع ${recipient} وتنزيل صورة QR. أرفق الصورة في المحادثة واضغط إرسال.`);
    } catch (e) {
      setError('تم فتح واتساب، لكن تعذر تنزيل صورة QR: ' + (e?.message || 'خطأ'));
    }
  }

  async function downloadQR() {
    if (!qrData) return;
    try {
      const dataUrl = await QRCode.toDataURL(qrData, { width: 600, margin: 2 });
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `QR-${selected?.student_code || 'student'}.png`;
      a.click();
    } catch (e) {
      setError('تعذر تجهيز صورة QR: ' + e.message);
    }
  }

  async function shareQR() {
    if (!qrData) return;
    const message = `بطاقة QR الخاصة بالطالب ${selected?.full_name || ''}.`;
    try {
      const dataUrl = await QRCode.toDataURL(qrData, { width: 600, margin: 2 });
      const blob = await (await fetch(dataUrl)).blob();
      const file = new File([blob], 'student-qr.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'بطاقة الطالب', text: message });
      } else {
        await downloadQR();
        window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
      }
    } catch {
      await downloadQR();
      window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
    }
  }

  async function manualStudentVisit(student) {
    if (!admin && !reception) return;
    setBusy(true);
    const { data, error: e } = await supabase.rpc('manual_student_visit', { p_student_id: student.id });
    setBusy(false);
    if (e) return setError('تعذر تسجيل الحركة اليدوية: ' + e.message);
    if (!data?.success) return setError(data?.message || 'تعذر تسجيل الحركة.');
    setManualVisitResult(data);
    setNotice(`تم تسجيل ${data.event === 'entry' ? 'دخول' : 'خروج'} الطالب ${data.student_name} يدويًا.`);
  }

  async function processQR(token) {
    const { data, error: e } = await supabase.rpc('process_student_qr', { p_token: token });
    if (e) throw e;
    if (!data?.success) throw new Error(data?.message || 'تعذر تسجيل الحركة.');
    setScanResult(data);
    return data;
  }

  async function generateMonthlyCharges() {
    if (!admin) return;
    const count = Math.max(1, Math.min(24, Number(billingCount) || 1));
    const [year, month] = billingMonth.split('-').map(Number);
    if (!year || !month) return setError('اختر شهر بداية صحيح.');
    const eligible = students.filter(st => st.active && Number(st.monthly_fee) > 0);
    if (!eligible.length) return setError('سجّل قيمة الاشتراك الشهري للطلاب أولاً من بيانات الطالب.');
    setBusy(true);
    const rows = [];
    for (const st of eligible) for (let i = 0; i < count; i++) {
      const billing = new Date(Date.UTC(year, month - 1 + i, 1)).toISOString().slice(0,10);
      if (!charges.some(ch => ch.student_id === st.id && ch.billing_month === billing)) rows.push({ student_id: st.id, charge_type: 'اشتراك شهري', amount: Number(st.monthly_fee), due_date: billing, status: 'unpaid', billing_month: billing });
    }
    if (!rows.length) { setBusy(false); return setNotice('الاشتراكات المحددة مسجلة بالفعل.'); }
    const { error: e } = await supabase.from('student_charges').insert(rows);
    setBusy(false);
    if (e) return setError('تعذر إنشاء الاشتراكات الشهرية: ' + e.message);
    setNotice('تم إنشاء ' + rows.length + ' مستحق شهري.'); await loadFinance();
  }

  async function editCharge(ch) {
    const raw = window.prompt('قيمة المستحق الجديدة بالجنيه:', String(ch.amount));
    if (raw === null) return;
    const amount = Number(raw);
    if (!Number.isFinite(amount) || amount <= 0) return setError('اكتب مبلغاً صحيحاً.');
    const due = window.prompt('تاريخ الاستحقاق YYYY-MM-DD:', ch.due_date || '');
    if (due === null) return;
    const paid = paymentAllocations.filter(a => a.charge_id === ch.id).reduce((sum,a) => sum + Number(a.amount),0);
    if (amount + 0.0001 < paid) return setError('المبلغ لا يمكن أن يقل عن المسدد.');
    setBusy(true);
    const { error: e } = await supabase.from('student_charges').update({ amount, due_date: due }).eq('id', ch.id);
    setBusy(false);
    if (e) return setError(e.message);
    setNotice('تم تعديل المستحق.'); await loadFinance();
  }

  async function deleteCharge(ch) {
    if (!window.confirm('حذف المستحق؟ سيتم فك توزيعاته مع الاحتفاظ بالدفعات النقدية.')) return;
    setBusy(true);
    const { error: ae } = await supabase.from('payment_allocations').delete().eq('charge_id', ch.id);
    if (ae) { setBusy(false); return setError(ae.message); }
    const { error: e } = await supabase.from('student_charges').delete().eq('id', ch.id);
    setBusy(false);
    if (e) return setError(e.message);
    setNotice('تم حذف المستحق.'); await loadFinance();
  }

  async function editPayment(p) {
    const raw = window.prompt('قيمة الدفعة الجديدة:', String(p.amount));
    if (raw === null) return;
    const amount = Number(raw);
    const allocated = paymentAllocations.filter(a => a.payment_id === p.id).reduce((sum,a) => sum + Number(a.amount),0);
    if (!Number.isFinite(amount) || amount <= 0 || amount + 0.0001 < allocated) return setError('المبلغ لا يمكن أن يقل عن الموزع (' + allocated + ' ج).');
    const notes = window.prompt('ملاحظات الدفعة:', p.notes || '');
    if (notes === null) return;
    setBusy(true);
    const { error: e } = await supabase.from('student_payments').update({ amount, notes: notes || null }).eq('id', p.id);
    setBusy(false);
    if (e) return setError(e.message);
    setNotice('تم تعديل الدفعة.'); await loadFinance();
  }

  async function deletePayment(p) {
    if (!window.confirm('حذف الدفعة وإلغاء توزيعاتها على المستحقات؟')) return;
    setBusy(true);
    const { error: ae } = await supabase.from('payment_allocations').delete().eq('payment_id', p.id);
    if (ae) { setBusy(false); return setError(ae.message); }
    const { error: e } = await supabase.from('student_payments').delete().eq('id', p.id);
    setBusy(false);
    if (e) return setError(e.message);
    setNotice('تم حذف الدفعة.'); await loadFinance();
  }
  async function addCharge(e) {
    e.preventDefault();
    if (!admin) return;
    const amount = Number(chargeForm.amount);
    if (!chargeForm.student_id || !chargeForm.charge_type.trim() || !Number.isFinite(amount) || amount <= 0 || !chargeForm.due_date) {
      return setError('أكمل بيانات المستحق بمبلغ صحيح وتاريخ استحقاق.');
    }
    setBusy(true);
    const { error: e2 } = await supabase.from('student_charges').insert({
      student_id: chargeForm.student_id,
      charge_type: chargeForm.charge_type.trim(),
      amount,
      due_date: chargeForm.due_date,
      status: chargeForm.status
    });
    setBusy(false);
    if (e2) return setError('تعذر إضافة المستحق: ' + e2.message);
    setChargeForm({ student_id: '', charge_type: 'اشتراك شهري', amount: '', due_date: new Date().toISOString().slice(0, 10), status: 'unpaid' });
    setNotice('تم تسجيل المستحق على الطالب.');
    await loadFinance();
  }

  async function addPayment(e) {
    e.preventDefault();
    if (!admin) return;
    const amount = Number(paymentForm.amount);
    if (!paymentForm.student_id || !Number.isFinite(amount) || amount <= 0) {
      return setError('اختر الطالب واكتب مبلغًا صحيحًا.');
    }
    setBusy(true);
    const { data: payment, error: paymentError } = await supabase.from('student_payments').insert({
      student_id: paymentForm.student_id,
      amount,
      recorded_by: session.user.id,
      notes: paymentForm.notes || null
    }).select('id').single();
    if (paymentError) {
      setBusy(false);
      return setError('تعذر تسجيل الدفعة: ' + paymentError.message);
    }

    // Automatically apply the new payment to the student's oldest outstanding charges first.
    const { data: outstandingCharges, error: chargesError } = await supabase.from('student_charges')
      .select('id,amount,due_date,status')
      .eq('student_id', paymentForm.student_id)
      .neq('status', 'cancelled')
      .order('due_date', { ascending: true });
    if (chargesError) {
      setBusy(false);
      setPaymentForm({ student_id: '', amount: '', notes: '' });
      await loadFinance();
      return setError('تم تسجيل الدفعة، لكن تعذر تحميل المستحقات لتوزيعها تلقائيًا: ' + chargesError.message);
    }

    const chargeIds = (outstandingCharges || []).map(ch => ch.id);
    let remainingPayment = amount;
    let allocationsToInsert = [];
    if (chargeIds.length) {
      const { data: existingAllocations, error: allocationsError } = await supabase.from('payment_allocations')
        .select('charge_id,amount').in('charge_id', chargeIds);
      if (allocationsError) {
        setBusy(false);
        setPaymentForm({ student_id: '', amount: '', notes: '' });
        await loadFinance();
        return setError('تم تسجيل الدفعة، لكن تعذر قراءة التوزيعات الحالية: ' + allocationsError.message);
      }
      for (const charge of outstandingCharges || []) {
        if (remainingPayment <= 0.0001) break;
        const alreadyPaid = (existingAllocations || [])
          .filter(a => a.charge_id === charge.id)
          .reduce((sum, a) => sum + Number(a.amount || 0), 0);
        const chargeRemaining = Math.max(0, Number(charge.amount || 0) - alreadyPaid);
        const applied = Math.min(remainingPayment, chargeRemaining);
        if (applied > 0.0001) {
          allocationsToInsert.push({ payment_id: payment.id, charge_id: charge.id, amount: applied });
          remainingPayment -= applied;
        }
      }
    }

    let allocationError = null;
    if (allocationsToInsert.length) {
      const { error } = await supabase.from('payment_allocations').insert(allocationsToInsert);
      allocationError = error;
    }
    setBusy(false);
    setPaymentForm({ student_id: '', amount: '', notes: '' });
    await loadFinance();
    if (allocationError) return setError('تم تسجيل الدفعة، لكن فشل توزيعها تلقائيًا: ' + allocationError.message);
    const allocated = amount - remainingPayment;
    setNotice(allocated > 0
      ? `تم تسجيل الدفعة وتوزيع ${allocated.toFixed(2)} ج تلقائيًا على أقدم المستحقات. المتبقي غير الموزع: ${remainingPayment.toFixed(2)} ج.`
      : 'تم تسجيل الدفعة. لا توجد مستحقات مفتوحة لتوزيعها عليها، والمبلغ محفوظ كدفعة غير موزعة.');
  }

  async function allocatePayment(e) {
    e.preventDefault();
    if (!admin) return;
    const payment = payments.find(p => p.id === allocationForm.payment_id);
    const charge = charges.find(ch => ch.id === allocationForm.charge_id);
    const amount = Number(allocationForm.amount);
    if (!payment || !charge || payment.student_id !== charge.student_id || !Number.isFinite(amount) || amount <= 0) {
      return setError('اختر دفعة ومستحقًا للطالب نفسه، واكتب مبلغًا صحيحًا.');
    }
    const usedFromPayment = paymentAllocations.filter(a => a.payment_id === payment.id).reduce((s, a) => s + Number(a.amount), 0);
    const usedForCharge = paymentAllocations.filter(a => a.charge_id === charge.id).reduce((s, a) => s + Number(a.amount), 0);
    const available = Number(payment.amount) - usedFromPayment;
    const remaining = Number(charge.amount) - usedForCharge;
    if (amount > available + 0.0001 || amount > remaining + 0.0001) {
      return setError(`المبلغ يتجاوز المتاح. المتبقي من الدفعة ${available.toFixed(2)} ج، والمتبقي على المستحق ${remaining.toFixed(2)} ج.`);
    }
    setBusy(true);
    const { error: e2 } = await supabase.from('payment_allocations').insert({
      payment_id: payment.id, charge_id: charge.id, amount
    });
    setBusy(false);
    if (e2) return setError('تعذر توزيع الدفعة: ' + e2.message);
    setAllocationForm({ payment_id: '', charge_id: '', amount: '' });
    setNotice('تم توزيع الدفعة على المستحق.');
    await loadFinance();
  }

  async function createReception(e) {
    e.preventDefault();
    if (!admin) return;
    if (!staffForm.full_name.trim() || !staffForm.email.trim() || staffForm.password.length < 8) {
      return setError('أدخل الاسم والبريد وكلمة مرور من 8 أحرف على الأقل.');
    }
    setBusy(true);
    const { data, error: e2 } = await supabase.functions.invoke('manage-reception-users', {
      body: {
        action: 'create',
        full_name: staffForm.full_name.trim(),
        email: staffForm.email.trim(),
        password: staffForm.password
      }
    });
    setBusy(false);
    if (e2) {
      let details = e2.message || 'خطأ غير معروف';
      try {
        const response = e2.context;
        if (response && typeof response.clone === 'function') {
          const bodyText = await response.clone().text();
          if (bodyText) details += ' — ' + bodyText.slice(0, 700);
        } else if (response) {
          details += ' — ' + JSON.stringify(response).slice(0, 700);
        }
      } catch (_) {}
      return setError('تعذر إنشاء الحساب: ' + details);
    }
    if (data?.error) return setError('تعذر إنشاء الحساب: ' + (typeof data.error === 'string' ? data.error : JSON.stringify(data.error)));
    setStaffForm({ full_name: '', email: '', password: '' });
    setNotice('تم إنشاء حساب موظفة الاستقبال.');
    loadStaff();
  }

  async function editReceptionName(member) {
    if (!admin) return;
    const nextName = window.prompt('اكتب اسم الموظفة الجديد:', member.full_name || '');
    if (nextName === null) return;
    if (!nextName.trim()) return setError('اسم الموظفة لا يمكن أن يكون فارغًا.');
    setBusy(true);
    const { error: e } = await supabase.from('staff_profiles')
      .update({ full_name: nextName.trim() }).eq('user_id', member.user_id).eq('role', 'reception');
    setBusy(false);
    if (e) return setError('تعذر تعديل اسم الموظفة: ' + e.message);
    setNotice('تم تعديل اسم الموظفة.');
    await loadStaff();
  }

  async function updateReceptionEmail(member) {
    const email = window.prompt('اكتب البريد الإلكتروني الجديد:', '');
    if (email === null) return;
    if (!email.trim()) return setError('اكتب بريدًا إلكترونيًا صحيحًا.');
    setBusy(true);
    const { data, error: e } = await supabase.functions.invoke('manage-reception-users', {
      body: { action: 'update_email', user_id: member.user_id, email: email.trim() }
    });
    setBusy(false);
    if (e) return setError('تعذر تعديل البريد: ' + e.message);
    if (data?.error) return setError(data.error);
    setNotice(data?.message || 'تم تحديث البريد.');
    await loadStaff();
  }

  async function resetReceptionPassword(member) {
    const password = window.prompt('اكتب كلمة المرور الجديدة (8 أحرف على الأقل):');
    if (password === null) return;
    if (password.length < 8) return setError('كلمة المرور يجب ألا تقل عن 8 أحرف.');
    setBusy(true);
    const { data, error: e } = await supabase.functions.invoke('manage-reception-users', {
      body: { action: 'reset_password', user_id: member.user_id, password }
    });
    setBusy(false);
    if (e) return setError('تعذر تغيير كلمة المرور: ' + e.message);
    if (data?.error) return setError(data.error);
    setNotice(data?.message || 'تم تغيير كلمة المرور.');
  }

  async function setReceptionActive(member, active) {
    if (!admin) return;
    if (!window.confirm(active ? 'تفعيل حساب الموظفة؟' : 'إيقاف حساب الموظفة؟')) return;
    setBusy(true);
    const { data, error: e } = await supabase.functions.invoke('manage-reception-users', {
      body: { action: 'set_active', user_id: member.user_id, active }
    });
    setBusy(false);
    if (e) return setError(e.message);
    if (data?.error) return setError(data.error);
    setNotice(data?.message || 'تم تحديث الحساب.');
    loadStaff();
  }

  function downloadTemplate() {
    const rows = [{
      student_code: '1001', full_name: 'اسم الطالب', stage: 'إعدادي',
      grade: 'الأول', phone: '01000000000',
      guardian_name: 'اسم ولي الأمر', guardian_whatsapp: '201000000000'
    }];
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Students');
    XLSX.writeFile(wb, 'alrowad-students-template.xlsx');
  }

  async function readImportFile(file) {
    setImportPreview([]);
    setImportErrors([]);
    if (!file) return;
    try {
      const data = await file.arrayBuffer();
      const wb = XLSX.read(data, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(ws, { defval: '' });
      if (rows.length > 5000) return setError('الحد الأقصى 5000 طالب في الملف الواحد.');
      const normalized = rows.map((r, i) => ({
        row_number: i + 2,
        student_code: String(r.student_code || '').trim(),
        full_name: String(r.full_name || '').trim(),
        stage: String(r.stage || '').trim(),
        grade: String(r.grade || '').trim(),
        phone: String(r.phone || '').trim(),
        guardian_name: String(r.guardian_name || '').trim(),
        guardian_whatsapp: String(r.guardian_whatsapp || '').trim()
      }));
      const errors = [];
      const seen = new Set();
      normalized.forEach(r => {
        if (!r.student_code || !r.full_name || !r.guardian_name || !r.guardian_whatsapp) {
          errors.push(`السطر ${r.row_number}: بيانات أساسية ناقصة.`);
        }
        if (seen.has(r.student_code) && r.student_code) {
          errors.push(`السطر ${r.row_number}: كود مكرر داخل الملف.`);
        }
        if (r.student_code) seen.add(r.student_code);
      });
      const existing = new Set(students.map(s => s.student_code));
      normalized.forEach(r => {
        if (existing.has(r.student_code)) errors.push(`السطر ${r.row_number}: الكود ${r.student_code} موجود بالفعل.`);
      });
      setImportPreview(normalized);
      setImportErrors(errors);
      setNotice(`تمت قراءة ${normalized.length} صفًا. راجع الأخطاء قبل الاستيراد.`);
    } catch (e) {
      setError('تعذر قراءة ملف Excel: ' + e.message);
    }
  }

  async function importStudents() {
    if (!admin || !importPreview.length) return;
    if (importErrors.length) return setError('عالج الأخطاء الظاهرة قبل الاستيراد.');
    const payload = importPreview.map(r => ({
      student_code: r.student_code, full_name: r.full_name,
      stage: r.stage, grade: r.grade, phone: r.phone,
      guardian_name: r.guardian_name, guardian_whatsapp: r.guardian_whatsapp
    }));
    setBusy(true);
    const { data, error: e } = await supabase.rpc('import_students_bulk', {
      p_students: payload
    });
    setBusy(false);
    if (e) return setError('تعذر الاستيراد: ' + e.message);
    setNotice(`انتهى الاستيراد: تمت إضافة ${data?.added ?? 0}، وتم تخطي ${data?.skipped ?? 0}.`);
    setImportErrors(data?.errors || []);
    setImportPreview([]);
    loadStudents();
  }

  const filteredStudents = () => {
    const q = query.trim().toLowerCase();
    return students.filter(s =>
      [s.full_name, s.student_code, s.phone, s.grade, s.stage]
        .some(v => String(v || '').toLowerCase().includes(q))
    );
  };

  if (page === 'reset-password') {
    return <div className="login-wrap"><div className="login-card">
      <h1>تعيين كلمة مرور جديدة</h1>
      <form onSubmit={async e => {
        e.preventDefault();
        if (newPassword.length < 8 || newPassword !== confirmPassword) {
          return setError('تأكد من كلمة المرور (8 أحرف على الأقل).');
        }
        setBusy(true);
        const { error: e2 } = await supabase.auth.updateUser({ password: newPassword });
        setBusy(false);
        if (e2) setError(e2.message);
        else { setNotice('تم تغيير كلمة المرور.'); await signOut(); }
      }}>
        <Field label="كلمة المرور الجديدة" type="password" value={newPassword} change={setNewPassword} />
        <Field label="تأكيد كلمة المرور" type="password" value={confirmPassword} change={setConfirmPassword} />
        <button className="primary full" disabled={busy}>حفظ</button>
      </form>
      {error && <div className="alert error">{error}</div>}
      {notice && <div className="alert info">{notice}</div>}
    </div></div>;
  }

  if (!session) {
    return <div className="login-wrap"><div className="login-card">
      <div className="brand-mark">RP</div>
      <p className="eyebrow">ALROWAD PRO</p>
      <h1>إدارة السنتر التعليمي</h1>
      <p className="muted">سجّل الدخول بحساب الموظف.</p>
      <form onSubmit={signIn}>
        <Field label="البريد الإلكتروني" value={email} change={setEmail} type="email" />
        <Field label="كلمة المرور" value={password} change={setPassword} type="password" />
        <button className="primary full" disabled={busy}>
          {busy ? 'جارٍ الدخول...' : 'تسجيل الدخول'}
        </button>
      </form>
      {error && <div className="alert error">{error}</div>}
      {!supabase && <div className="alert info">إعدادات Supabase غير موجودة.</div>}
      <div className="secure"><ShieldCheck size={16} /> لا تشارك كلمة المرور أو مفاتيح المشروع.</div>
    </div></div>;
  }

  if (!profileReady || !profile) {
    return <div className="login-wrap"><div className="login-card">
      <p>جارٍ تحميل صلاحيات الحساب...</p>
      {error && <div className="alert error">{error}</div>}
    </div></div>;
  }

  const visibleNav = nav.filter(([id]) => {
    if (reception) return id === 'scan';
    if (!admin) return !['staff', 'finance', 'visits', 'reports', 'classes'].includes(id);
    return true;
  });

  return <div className="app-shell">
    <aside className={mobileOpen ? 'sidebar open' : 'sidebar'}>
      <div className="brand">
        <div className="brand-mark small">RP</div>
        <div><b>سنتر الرواد برو</b><small>إدارة السنتر</small></div>
        <button className="icon-btn mobile-close" onClick={() => setMobileOpen(false)}><X /></button>
      </div>
      <div className="nav-label">القائمة الرئيسية</div>
      {visibleNav.map(([id, label, Icon]) => <button key={id}
        className={'nav-item ' + (page === id ? 'active' : '')}
        onClick={() => {
          setPage(id);
          setMobileOpen(false);
          setError('');
          setNotice('');
          setQuery('');
          setForm(null);
          setEditing(null);
        }}>
        <Icon size={19} />{label}
      </button>)}
      <div className="sidebar-bottom">
        <div className="user-mini">
          <UserRound />
          <div><b>{profile.full_name || session.user.email}</b>
            <small>{admin ? 'مدير السنتر' : 'موظفة استقبال'}</small></div>
        </div>
        <button className="nav-item" onClick={signOut}><LogOut size={19} /> تسجيل الخروج</button>
      </div>
    </aside>

    <main className="main">
      <header className="topbar">
        <button className="icon-btn menu-btn" onClick={() => setMobileOpen(true)}><Menu /></button>
        <div>
          <b>{nav.find(n => n[0] === page)?.[1] || 'سنتر الرواد برو'}</b>
          <small>مرحباً بك في سنتر الرواد برو</small>
        </div>
        <button className="icon-btn" title="الإشعارات"><Bell /></button>
      </header>

      <div className="content">
        {error && <div className="alert error">{error}</div>}
        {notice && <div className="alert info">{notice}</div>}

        {page === 'home' && admin && <>
          <div className="welcome">
            <div><p className="eyebrow">لوحة الإدارة</p>
              <h1>كل تفاصيل السنتر في مكان واحد</h1>
              <p>إدارة الطلاب والمدرسين والمجموعات والحضور.</p></div>
            <div className="welcome-icon"><LayoutDashboard size={42} /></div>
          </div>
          <div className="stats">
            <div onClick={() => setDashboardDetail(v => v === 'students' ? '' : 'students')} role="button" tabIndex={0} style={{cursor:'pointer'}}>
              <Stat icon={Users} title="الطلاب" value={students.length} hint="اضغط لعرض قائمة الطلاب" />
            </div>
            <div onClick={() => { setDirectoryView('today'); setDashboardDetail(v => v === 'teachers' ? '' : 'teachers'); }} role="button" tabIndex={0} style={{cursor:'pointer'}}>
              <Stat icon={GraduationCap} title="المدرسون" value={teachers.length} hint="اضغط لعرض قائمة المدرسين" />
            </div>
            <div onClick={() => { setDirectoryView('today'); setDashboardDetail(v => v === 'groups' ? '' : 'groups'); }} role="button" tabIndex={0} style={{cursor:'pointer'}}>
              <Stat icon={BookOpen} title="المجموعات" value={groups.length} hint="اضغط لعرض المجموعات" />
            </div>
            <div onClick={() => { setShowPresentStudents(v => !v); setDashboardDetail(''); }} role="button" tabIndex={0} style={{cursor:'pointer'}}>
              <Stat icon={UserCheck} title="داخل السنتر اليوم" value={visits.filter(v => !v.exit_at).length} hint="اضغط لمعرفة الطلاب الموجودين الآن" />
            </div>
          </div>
          {dashboardDetail === 'students' && <>
            <h2>قائمة الطلاب</h2>
            <DataTable headers={['اسم الطالب','الكود','المرحلة','الصف','الحالة']}
              rows={students.map(st => <>
                <td>{st.full_name}</td><td>{st.student_code || '—'}</td><td>{st.stage || '—'}</td><td>{st.grade || '—'}</td><td>{st.active ? 'نشط' : 'متوقف'}</td>
              </>)} />
          </>}
          {dashboardDetail === 'teachers' && <>
            <h2>{directoryView === 'all' ? 'كل المدرسين' : directoryView === 'today' ? 'مدرسو اليوم' : 'مدرسو يوم ' + days[Number(directoryDay)]}</h2>
            {directoryControls}
            <DataTable headers={['اسم المدرس','المادة','المجموعات','المواعيد','الحالة']}
              rows={listedTeachers.map(t => {
                const teacherRows = directoryView === 'all'
                  ? schedules.filter(sc => sc.active && sc.teaching_groups?.teacher_id === t.id)
                  : visibleSchedules.filter(sc => sc.teaching_groups?.teacher_id === t.id);
                return <>
                  <td>{t.full_name}</td><td>{t.subject || '—'}</td>
                  <td>{teacherRows.length ? teacherRows.map(sc => sc.teaching_groups?.group_name || '—').join('، ') : '—'}</td>
                  <td>{teacherRows.length ? teacherRows.map(sc => `${days[Number(sc.day_of_week)]} ${sc.starts_at?.slice(0,5) || ''}-${sc.ends_at?.slice(0,5) || ''}`).join(' | ') : '—'}</td>
                  <td>{t.active ? 'نشط' : 'متوقف'}</td>
                </>;
              })} />
            {listedTeachers.length === 0 && <p className="muted">لا يوجد مدرسون لديهم حصص في هذا الاختيار.</p>}
          </>}
          {dashboardDetail === 'groups' && <>
            <h2>{directoryView === 'all' ? 'كل المجموعات' : directoryView === 'today' ? 'مجموعات اليوم' : 'مجموعات يوم ' + days[Number(directoryDay)]}</h2>
            {directoryControls}
            <DataTable headers={['اسم المجموعة','الصف','المدرس','اليوم','من','إلى','القاعة','الحالة']}
              rows={listedGroups.map(g => {
                const groupRows = directoryView === 'all'
                  ? schedules.filter(sc => sc.group_id === g.id && sc.active)
                  : visibleSchedules.filter(sc => sc.group_id === g.id);
                return <>
                  <td>{g.group_name}</td><td>{g.grade || '—'}</td><td>{g.teachers?.full_name || '—'}</td>
                  <td>{groupRows.length ? groupRows.map(sc => days[Number(sc.day_of_week)]).join('، ') : '—'}</td>
                  <td>{groupRows.length ? groupRows.map(sc => sc.starts_at?.slice(0,5) || '—').join('، ') : '—'}</td>
                  <td>{groupRows.length ? groupRows.map(sc => sc.ends_at?.slice(0,5) || '—').join('، ') : '—'}</td>
                  <td>{g.room || '—'}</td><td>{g.active ? 'نشطة' : 'متوقفة'}</td>
                </>;
              })} />
            {listedGroups.length === 0 && <p className="muted">لا توجد مجموعات مجدولة في هذا الاختيار.</p>}
          </>}
          {showPresentStudents && <>
            <h2>الطلاب الموجودون داخل السنتر الآن</h2>
            <DataTable headers={['الطالب','الكود','وقت الدخول','الحالة']}
              rows={visits.filter(v => !v.exit_at).map(v => <>
                <td>{v.students?.full_name || '—'}</td>
                <td>{v.students?.student_code || '—'}</td>
                <td>{dateText(v.entry_at)}</td>
                <td>داخل السنتر</td>
              </>)} />
            {visits.filter(v => !v.exit_at).length === 0 && <p className="muted">لا يوجد طلاب مسجلون داخل السنتر حاليًا.</p>}
          </>}
          <h2>زيارات اليوم</h2>
          <DataTable headers={['الطالب', 'الكود', 'الدخول', 'الخروج', 'الحالة']}
            rows={visits.slice(0, 10).map(v => <>
              <td>{v.students?.full_name || '—'}</td>
              <td>{v.students?.student_code || '—'}</td>
              <td>{dateText(v.entry_at)}</td>
              <td>{dateText(v.exit_at)}</td>
              <td>{v.exit_at ? 'غادر' : 'داخل السنتر'}</td>
            </>)} />
        </>}

        {page === 'students' && <>
          <Head title="الطلاب" sub="إدارة بيانات الطلاب وأولياء الأمور" refresh={() => loadStudents()} />
          {admin && <div className="toolbar-actions">
            <button className="primary" onClick={() => {
              setStudentForm(emptyStudent);
              setForm({ kind: 'student' });
              setEditing(null);
            }}>＋ إضافة طالب</button>
            <button className="secondary" onClick={downloadTemplate}><Download size={16} /> قالب Excel</button>
          </div>}

          {form?.kind === 'student' && <PanelForm title="إضافة طالب" onSubmit={saveStudent}
            busy={busy} cancel={() => setForm(null)}>
            <Field label="كود الطالب" value={studentForm.student_code} change={v => setStudentForm({ ...studentForm, student_code: v })} />
            <Field label="اسم الطالب" value={studentForm.full_name} change={v => setStudentForm({ ...studentForm, full_name: v })} />
            <Field label="المرحلة" value={studentForm.stage} change={v => setStudentForm({ ...studentForm, stage: v })} required={false} />
            <Field label="الصف" value={studentForm.grade} change={v => setStudentForm({ ...studentForm, grade: v })} required={false} />
            <Field label="هاتف الطالب" value={studentForm.phone} change={v => setStudentForm({ ...studentForm, phone: v })} required={false} />
            <Field label="الاشتراك الشهري بالجنيه" type="number" value={studentForm.monthly_fee} change={v => setStudentForm({ ...studentForm, monthly_fee: v })} required={false} />
            <Field label="اسم ولي الأمر" value={studentForm.guardian_name} change={v => setStudentForm({ ...studentForm, guardian_name: v })} />
            <Field label="واتساب ولي الأمر" value={studentForm.guardian_whatsapp} change={v => setStudentForm({ ...studentForm, guardian_whatsapp: v })} />
          </PanelForm>}

          {admin && <div className="panel">
            <h2><FileSpreadsheet size={18} /> استيراد الطلاب من Excel</h2>
            <p className="muted">استخدم قالب Excel، والحد الأقصى 5000 طالب في الملف الواحد.</p>
            <input type="file" accept=".xlsx,.xls" onChange={e => readImportFile(e.target.files?.[0])} />
            {importPreview.length > 0 && <>
              <p>عدد الصفوف المقروءة: {importPreview.length}</p>
              {importErrors.length > 0 && <div className="alert error">
                {importErrors.slice(0, 20).map((x, i) => <div key={i}>{x}</div>)}
                {importErrors.length > 20 && <p>وأخطاء أخرى...</p>}
              </div>}
              <button className="primary" disabled={busy || importErrors.length > 0} onClick={importStudents}>استيراد الطلاب</button>
              <button className="secondary" onClick={() => { setImportPreview([]); setImportErrors([]); }}>إلغاء المعاينة</button>
            </>}
          </div>}

          {editing && page === 'students' && <PanelForm title="تعديل الطالب"
            onSubmit={async e => {
              e.preventDefault();
              setBusy(true);
              const { error: e2 } = await supabase.from('students').update({
                student_code: form.student_code,
                full_name: form.full_name,
                stage: form.stage || null,
                grade: form.grade || null,
                phone: form.phone || null,
                monthly_fee: form.monthly_fee === '' ? null : Number(form.monthly_fee)
              }).eq('id', editing.id);
              setBusy(false);
              if (e2) setError(e2.message);
              else {
                setNotice('تم تعديل الطالب.');
                setEditing(null);
                setForm(null);
                loadStudents();
              }
            }} busy={busy} cancel={() => { setEditing(null); setForm(null); }}>
            <Field label="الكود" value={form.student_code} change={v => setForm({ ...form, student_code: v })} />
            <Field label="الاسم" value={form.full_name} change={v => setForm({ ...form, full_name: v })} />
            <Field label="المرحلة" value={form.stage} change={v => setForm({ ...form, stage: v })} required={false} />
            <Field label="الصف" value={form.grade} change={v => setForm({ ...form, grade: v })} required={false} />
            <Field label="الهاتف" value={form.phone} change={v => setForm({ ...form, phone: v })} required={false} />
          </PanelForm>}

          <SearchBox query={query} setQuery={setQuery} />
          {admin && <div className="panel">
            <h2>إرسال QR لمجموعة طلاب</h2>
            <p className="muted">حدد الطلاب واختر لكل طالب هل ترسل البطاقة للطالب أم لولي الأمر.</p>
            <div style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'}}>
              <button type="button" className="secondary" onClick={() => setBulkRecipients(prev => {
                const next = {...prev};
                filteredStudents().filter(s => s.active).forEach(s => { next[s.id + ':selected'] = true; });
                return next;
              })}>تحديد الكل</button>
              <button type="button" className="secondary" onClick={() => setBulkRecipients({})}>إلغاء التحديد</button>
              <button type="button" className="primary" disabled={busy} onClick={startBulkQR}>إرسال QR للمحددين</button>
              {bulkCurrent && <span className="muted">آخر تجهيز: {bulkCurrent.name} — {bulkCurrent.recipient}</span>}
              {bulkQueue.length > 0 && <button type="button" className="secondary" onClick={prepareNextBulkQR}>تجهيز الطالب التالي ({bulkQueue.length})</button>}
            </div>
            <p className="muted">واتساب العادي لا يرسل صورًا لمجموعة محادثات تلقائيًا؛ لكل طالب ستُفتح محادثته وتُنزل صورته، وتحتاج إرفاق الصورة والضغط على إرسال. الإرسال الآلي الكامل يتطلب WhatsApp Business API.</p>
          </div>}
          <DataTable headers={[...(admin ? ['تحديد'] : []), 'الكود', 'الاسم', 'المرحلة', 'الصف', 'الهاتف', 'الحالة', 'QR', 'سجل الحضور', ...(admin ? ['مستلم QR', 'الإجراءات'] : [])]}
            rows={filteredStudents().map(s => <>
              {admin && <td><input type="checkbox" checked={!!bulkRecipients[s.id + ':selected']} disabled={!s.active} onChange={e => setBulkRecipients(prev => ({...prev,[s.id + ':selected']:e.target.checked}))} /></td>}
              <td>{s.student_code}</td><td>{s.full_name}</td><td>{s.stage || '—'}</td>
              <td>{s.grade || '—'}</td><td>{s.phone || '—'}</td>
              <td>{s.active ? 'نشط' : 'متوقف'}</td>
              <td><button className="text-btn" disabled={!s.active || !admin} onClick={() => issueQR(s)}>إصدار QR</button></td>
              <td><button className="text-btn" disabled={busy || !s.active} onClick={() => sendAttendanceRecord(s)}>إرسال السجل</button></td>
              {admin && <td><select value={bulkRecipients[s.id] || 'guardian'} onChange={e => setBulkRecipients(prev => ({...prev,[s.id]:e.target.value}))}>
                <option value="guardian">ولي الأمر</option><option value="student">الطالب</option>
              </select></td>}
              {admin && <td>
                <button className="text-btn" onClick={() => beginEdit(s, ['student_code', 'full_name', 'stage', 'grade', 'phone', 'monthly_fee'])}>تعديل</button>
                <button className="text-btn" onClick={() => toggleRow('students', s, loadStudents)}>{s.active ? 'إيقاف' : 'تفعيل'}</button>
                <button className="text-btn" onClick={() => deleteStudent(s)}>حذف</button>
              </td>}
            </>)} />
        </>}

        {page === 'enrollments' && admin && <>
          <Head title="اشتراكات الطلاب" sub="ربط الطلاب بالمجموعات وإدارة الاشتراكات" refresh={loadEnrollments} />
          <div className="panel">
            <h2>إضافة طالب إلى مجموعة</h2>
            <form onSubmit={addEnrollment} style={{ display: 'grid', gap: 12 }}>
              <label>الطالب
                <select required value={enrollmentForm.student_id} onChange={e => setEnrollmentForm({ ...enrollmentForm, student_id: e.target.value })}>
                  <option value="">اختر الطالب</option>
                  {students.filter(s => s.active).map(s => <option key={s.id} value={s.id}>{s.full_name} - {s.student_code}</option>)}
                </select>
              </label>
              <label>المجموعة
                <select required value={enrollmentForm.group_id} onChange={e => setEnrollmentForm({ ...enrollmentForm, group_id: e.target.value })}>
                  <option value="">اختر المجموعة</option>
                  {groups.filter(g => g.active).map(g => <option key={g.id} value={g.id}>{g.group_name}</option>)}
                </select>
              </label>
              <button className="primary" disabled={busy}>حفظ الاشتراك</button>
            </form>
          </div>
          <SearchBox query={query} setQuery={setQuery} />
          <DataTable headers={['الطالب', 'الكود', 'المجموعة', 'تاريخ الاشتراك', 'الحالة', 'الإجراء']}
            rows={enrollments.filter(r => (r.students?.full_name || '').includes(query) || (r.teaching_groups?.group_name || '').includes(query)).map(r => <>
              <td>{r.students?.full_name || '—'}</td><td>{r.students?.student_code || '—'}</td>
              <td>{r.teaching_groups?.group_name || '—'}</td><td>{r.enrolled_at || '—'}</td>
              <td>{r.active ? 'نشط' : 'متوقف'}</td>
              <td><Action label={r.active ? 'إيقاف' : 'تفعيل'} onClick={() => toggleEnrollment(r)} /></td>
            </>)} />
        </>}

        {page === 'teachers' && admin && <>
          <Head title="المدرسون" sub="إضافة وتعديل وإيقاف وحذف المدرسين" refresh={loadTeachers} />
          {directoryControls}
          <button className="primary" onClick={() => beginAdd(emptyTeacher)}>＋ إضافة مدرس</button>
          {form && <PanelForm title={editing ? 'تعديل مدرس' : 'مدرس جديد'}
            onSubmit={e => saveEntity(e, 'teachers', ['full_name', 'subject', 'phone'], 'المدرس', loadTeachers)}
            busy={busy} cancel={() => { setForm(null); setEditing(null); }}>
            <Field label="اسم المدرس" value={form.full_name} change={v => setForm({ ...form, full_name: v })} />
            <Field label="المادة" value={form.subject} change={v => setForm({ ...form, subject: v })} />
            <Field label="الهاتف" value={form.phone} change={v => setForm({ ...form, phone: v })} required={false} />
          </PanelForm>}
          <DataTable headers={['الاسم', 'المادة', 'الهاتف', 'الحالة', 'الإجراءات']}
            rows={listedTeachers.map(t => {
              const teacherSchedules = visibleSchedules.filter(sc => sc.teaching_groups?.teacher_id === t.id);
              return <>
              <td>{t.full_name}</td><td>{t.subject || '—'}</td><td>{t.phone || '—'}{directoryView !== 'all' && teacherSchedules.length > 0 ? <div className="muted">{teacherSchedules.map(sc => `${sc.teaching_groups?.group_name || 'مجموعة'}: ${sc.starts_at?.slice(0,5) || ''} - ${sc.ends_at?.slice(0,5) || ''}`).join(' | ')}</div> : null}</td>
              <td>{t.active ? 'نشط' : 'متوقف'}</td>
              <td>
                <Action label="تعديل" onClick={() => beginEdit(t, ['full_name', 'subject', 'phone'])} />
                <Action label={t.active ? 'إيقاف' : 'تفعيل'} onClick={() => toggleRow('teachers', t, loadTeachers)} />
                <Action label="حذف" danger onClick={() => deleteRow('teachers', t, 'المدرس', loadTeachers)} />
              </td>
              </> ;
            })} />
        </>}

        {page === 'groups' && admin && <>
          <Head title="المجموعات" sub="إدارة المجموعات وربط المدرسين" refresh={loadGroups} />
          {directoryControls}
          <button className="primary" onClick={() => beginAdd(emptyGroup)}>＋ إضافة مجموعة</button>
          {form && <PanelForm title={editing ? 'تعديل مجموعة' : 'مجموعة جديدة'}
            onSubmit={e => saveEntity(e, 'teaching_groups', ['group_name', 'grade', 'room', 'teacher_id'], 'المجموعة', loadGroups)}
            busy={busy} cancel={() => { setForm(null); setEditing(null); }}>
            <Field label="اسم المجموعة" value={form.group_name} change={v => setForm({ ...form, group_name: v })} />
            <Field label="الصف" value={form.grade} change={v => setForm({ ...form, grade: v })} />
            <Field label="القاعة" value={form.room} change={v => setForm({ ...form, room: v })} required={false} />
            <label>المدرس
              <select value={form.teacher_id || ''} onChange={e => setForm({ ...form, teacher_id: e.target.value })}>
                <option value="">بدون مدرس</option>
                {teachers.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}
              </select>
            </label>
          </PanelForm>}
          <DataTable headers={['المجموعة', 'المدرس', 'الصف', 'القاعة', 'الحالة', 'الإجراءات']}
            rows={listedGroups.map(g => {
              const groupSchedules = visibleSchedules.filter(sc => sc.group_id === g.id);
              return <>
              <td>{g.group_name}</td><td>{g.teachers?.full_name || '—'}</td>
              <td>{g.grade || '—'}</td><td>{g.room || '—'}</td><td>{g.active ? 'نشطة' : 'متوقفة'}{directoryView !== 'all' && groupSchedules.length > 0 ? <div className="muted">{groupSchedules.map(sc => `${sc.starts_at?.slice(0,5) || ''} - ${sc.ends_at?.slice(0,5) || ''}`).join(' | ')}</div> : null}</td>
              <td>
                <Action label="تعديل" onClick={() => beginEdit(g, ['group_name', 'grade', 'room', 'teacher_id'])} />
                <Action label={g.active ? 'إيقاف' : 'تفعيل'} onClick={() => toggleRow('teaching_groups', g, loadGroups)} />
                <Action label="حذف" danger onClick={() => deleteRow('teaching_groups', g, 'المجموعة', loadGroups)} />
              </td>
              </>;
            })} />
        </>}

        {page === 'schedules' && admin && <>
          <Head title="الجداول والحصص" sub="مواعيد المجموعات الأسبوعية" refresh={loadSchedules} />
          <button className="primary" onClick={() => beginAdd(emptySchedule)}>＋ إضافة موعد</button>
          {form && <PanelForm title={editing ? 'تعديل موعد' : 'موعد جديد'}
            onSubmit={e => saveEntity(e, 'schedules', ['group_id', 'day_of_week', 'starts_at', 'ends_at'], 'الموعد', loadSchedules)}
            busy={busy} cancel={() => { setForm(null); setEditing(null); }}>
            <label>المجموعة
              <select required value={form.group_id || ''} onChange={e => setForm({ ...form, group_id: e.target.value })}>
                <option value="">اختر مجموعة</option>
                {groups.filter(g => g.active).map(g => <option key={g.id} value={g.id}>{g.group_name}</option>)}
              </select>
            </label>
            <label>اليوم
              <select value={form.day_of_week} onChange={e => setForm({ ...form, day_of_week: e.target.value })}>
                {days.map((d, i) => <option key={i} value={i}>{d}</option>)}
              </select>
            </label>
            <Field label="من" type="time" value={form.starts_at} change={v => setForm({ ...form, starts_at: v })} />
            <Field label="إلى" type="time" value={form.ends_at} change={v => setForm({ ...form, ends_at: v })} />
          </PanelForm>}
          <DataTable headers={['المجموعة', 'اليوم', 'من', 'إلى', 'الحالة', 'الإجراءات']}
            rows={schedules.map(s => <>
              <td>{s.teaching_groups?.group_name || '—'}</td>
              <td>{days[s.day_of_week] || '—'}</td>
              <td>{String(s.starts_at || '').slice(0, 5)}</td>
              <td>{String(s.ends_at || '').slice(0, 5)}</td>
              <td>{s.active ? 'نشط' : 'متوقف'}</td>
              <td>
                <Action label="تعديل" onClick={() => beginEdit(s, ['group_id', 'day_of_week', 'starts_at', 'ends_at'])} />
                <Action label={s.active ? 'إيقاف' : 'تفعيل'} onClick={() => toggleRow('schedules', s, loadSchedules)} />
                <Action label="حذف" danger onClick={() => deleteRow('schedules', s, 'الموعد', loadSchedules)} />
              </td>
            </>)} />
        </>}

        {page === 'classes' && admin && <>
          <Head title="الحصص والحضور" sub="إنشاء الحصص وتسجيل حضور الطلاب" refresh={() => loadClassSessions()} />
          <div className="panel">
            <h2>إنشاء حصة من جدول أسبوعي</h2>
            <form onSubmit={createClassSession} style={{ display: 'grid', gap: 12 }}>
              <label>موعد المجموعة
                <select required value={sessionForm.schedule_id} onChange={e => setSessionForm({ ...sessionForm, schedule_id: e.target.value })}>
                  <option value="">اختر موعدًا</option>
                  {schedules.filter(s => s.active).map(s => <option key={s.id} value={s.id}>{s.teaching_groups?.group_name || 'مجموعة'} — {days[s.day_of_week]} ({String(s.starts_at).slice(0,5)}–{String(s.ends_at).slice(0,5)})</option>)}
                </select>
              </label>
              <Field label="تاريخ الحصة" type="date" value={sessionForm.session_date} change={v => setSessionForm({ ...sessionForm, session_date: v })} />
              <button className="primary" disabled={busy}>إنشاء الحصة</button>
            </form>
          </div>
          <div className="panel">
            <h2>تسجيل الحضور</h2>
            <label>اختر الحصة
              <select value={selectedSession} onChange={e => loadClassAttendance(e.target.value)}>
                <option value="">اختر حصة</option>
                {classSessions.map(s => <option key={s.id} value={s.id}>{s.schedules?.teaching_groups?.group_name || 'مجموعة'} — {s.session_date} — {String(s.schedules?.starts_at || '').slice(0,5)}</option>)}
              </select>
            </label>
            {selectedSession && <DataTable headers={['الطالب', 'الكود', 'الحالة', 'تسجيل الحضور', 'تسجيل الغياب']}
              rows={enrollments.filter(en => en.active && en.group_id === classSessions.find(s => s.id === selectedSession)?.schedules?.group_id).map(en => {
                const attendance = classAttendance.find(a => a.student_id === en.student_id);
                return <>
                  <td>{en.students?.full_name || '—'}</td><td>{en.students?.student_code || '—'}</td>
                  <td>{attendance?.status === 'present' ? 'حاضر' : attendance?.status === 'absent' ? 'غائب' : 'لم يسجل'}</td>
                  <td><Action label="حاضر" onClick={() => setClassAttendanceStatus(en.student_id, 'present')} /></td>
                  <td><Action label="غائب" onClick={() => setClassAttendanceStatus(en.student_id, 'absent')} /></td>
                </>;
              })} />}
            {selectedSession && classAttendance.length === 0 && <p className="muted">لم يتم تسجيل حضور لهذه الحصة بعد.</p>}
          </div>
          <h2>الحصص المسجلة</h2>
          <DataTable headers={['المجموعة', 'التاريخ', 'وقت البداية', 'وقت النهاية', 'الحالة']}
            rows={classSessions.map(s => <>
              <td>{s.schedules?.teaching_groups?.group_name || '—'}</td><td>{s.session_date}</td>
              <td>{dateText(s.starts_at)}</td><td>{dateText(s.ends_at)}</td><td>{s.status || '—'}</td>
            </>)} />
        </>}
        {page === 'scan' && <>
          {(admin || reception) && <div className="panel">
            <h2>تسجيل حضور يدوي بدون QR</h2>
            <p className="muted">ابحث عن الطالب واضغط تسجيل الحركة. الزر يتبدل تلقائيًا بين الدخول والخروج حسب آخر زيارة مفتوحة.</p>
            <SearchBox query={manualStudentQuery} setQuery={setManualStudentQuery} />
            <DataTable headers={['الطالب','الكود','الإجراء']}
              rows={students.filter(st => st.active && (!manualStudentQuery ||
                (st.full_name || '').includes(manualStudentQuery) ||
                (st.student_code || '').includes(manualStudentQuery))).slice(0,30).map(st => <>
                <td>{st.full_name}</td><td>{st.student_code || '—'}</td>
                <td><Action label="تسجيل دخول / خروج" onClick={() => {
                  if (window.confirm(`تسجيل حركة للطالب ${st.full_name}؟ إذا كان داخل السنتر فسيتم تسجيل خروجه.`)) manualStudentVisit(st);
                }} /></td>
              </>)} />
            {manualVisitResult && <div className="alert info">تم تسجيل {manualVisitResult.event === 'entry' ? 'دخول' : 'خروج'}: {manualVisitResult.student_name}</div>}
          </div>}
          <Scanner onScan={processQR} result={scanResult} setResult={setScanResult} />
        </>}

        {page === 'student-qr' && admin && <>
          <Head title="بطاقة الطالب" sub="رمز QR الخاص بالطالب" />
          <div className="qr-card">
            <h2>{selected?.full_name}</h2>
            <p>{selected?.student_code} · {selected?.grade || '—'}</p>
            <QRCodeCanvas value={qrData} />
            <p className="muted">احتفظ بالرمز وشاركه مع الطالب أو ولي الأمر بطريقة آمنة.</p>
            <button className="secondary" onClick={() => navigator.clipboard?.writeText(qrData)}><Copy size={16} /> نسخ الرمز</button>
            <button className="secondary" onClick={downloadQR}><Download size={16} /> تنزيل صورة QR</button>
            <button className="secondary" onClick={shareQR}>مشاركة QR / واتساب</button>
            <button className="secondary" disabled={!selected?.phone} onClick={() => sendQRTo(selected?.phone, 'الطالب')}>إرسال QR إلى رقم الطالب {selected?.phone ? `(${selected.phone})` : '(لا يوجد رقم مسجل)'}</button>
            <button className="secondary" disabled={!selected?.guardian_whatsapp} onClick={() => sendQRTo(selected?.guardian_whatsapp, 'ولي الأمر')}>إرسال QR إلى ولي الأمر {selected?.guardian_whatsapp ? `(${selected.guardian_whatsapp})` : '(لا يوجد رقم مسجل)'}</button>
            <p className="muted">سيتم تنزيل صورة QR وفتح محادثة واتساب بالرقم المحدد. أرفق الصورة يدويًا ثم اضغط إرسال؛ الإرسال لا يتم تلقائيًا.</p>
            <button className="secondary" onClick={() => setPage('students')}>العودة للطلاب</button>
          </div>
        </>}

        {page === 'visits' && admin && <>
          <Head title="سجل الزيارات" sub="ابحث بالتاريخ واعرف عدد مرات الدخول وحمّل التقرير" refresh={loadVisits} />
          <div className="panel" style={{display:'flex',gap:12,flexWrap:'wrap',alignItems:'end'}}>
            <label>من تاريخ<input type="date" value={visitsFrom} onChange={e=>setVisitsFrom(e.target.value)} /></label>
            <label>إلى تاريخ<input type="date" value={visitsTo} onChange={e=>setVisitsTo(e.target.value)} /></label>
            <button className="primary" onClick={()=>loadVisits()}>عرض التقرير</button>
            <button className="secondary" onClick={()=>{setVisitsFrom('');setVisitsTo('');setQuery('');setTimeout(()=>loadVisits(),0);}}>مسح التصفية</button>
            <button className="secondary" onClick={exportVisitReport}><Download size={16}/> تحميل Excel</button>
          </div>
          <div className="stats">
            <Stat icon={UserCheck} title="ما زالوا داخل السنتر" value={visits.filter(v => !v.exit_at).length} hint="ضمن النتائج المعروضة" />
            <Stat icon={History} title="عدد مرات الدخول" value={visits.length} hint={visitsFrom || visitsTo ? 'حسب الفترة المحددة' : 'آخر 500 زيارة'} />
          </div>
          <SearchBox query={query} setQuery={setQuery} />
          <div className="panel" style={{display:'flex',gap:10,flexWrap:'wrap',alignItems:'center'}}>
            <button type="button" className="secondary" onClick={() => setSelectedVisitStudents([...new Set(visits.filter(v => (v.students?.full_name || '').includes(query) || (v.students?.student_code || '').includes(query)).map(v => v.student_id))])}>تحديد الكل</button>
            <button type="button" className="secondary" onClick={() => setSelectedVisitStudents([])}>إلغاء التحديد</button>
            <button type="button" className="primary" disabled={busy || !selectedVisitStudents.length} onClick={startVisitMessages}>تجهيز رسائل السجل للمحددين ({selectedVisitStudents.length})</button>
            {visitMessageQueue.length > 0 && <button type="button" className="secondary" onClick={nextVisitMessage}>فتح رسالة الطالب التالي ({visitMessageQueue.length})</button>}
            {visitMessageCurrent && <span className="muted">آخر رسالة تم تجهيزها: {visitMessageCurrent}</span>}
          </div>
          <p className="muted">حدد الطلاب ثم جهّز الرسائل. واتساب العادي يحتاج فتح كل محادثة والضغط على إرسال بنفسك.</p>
          <DataTable headers={['تحديد', 'الطالب', 'الكود', 'وقت الدخول', 'موظف الدخول', 'وقت الخروج', 'موظف الخروج', 'الحالة']}
            rows={visits.filter(v =>
              (v.students?.full_name || '').includes(query) ||
              (v.students?.student_code || '').includes(query)
            ).map(v => <>
              <td><input type="checkbox" checked={selectedVisitStudents.includes(v.student_id)} onChange={e => setSelectedVisitStudents(prev => e.target.checked ? [...new Set([...prev,v.student_id])] : prev.filter(id => id !== v.student_id))} /></td>
              <td>{v.students?.full_name || '—'}</td>
              <td>{v.students?.student_code || '—'}</td>
              <td>{dateText(v.entry_at)}</td><td>{v.entry_staff_name || '—'}</td>
              <td>{dateText(v.exit_at)}</td><td>{v.exit_staff_name || '—'}</td>
              <td>{v.exit_at ? 'غادر' : 'داخل السنتر'}</td>
            </>)} />
        </>}

        {page === 'staff' && admin && <>
          <Head title="موظفات الاستقبال" sub="إنشاء الحسابات وتفعيلها وإيقافها" refresh={loadStaff} />
          <div className="panel">
            <h2>إنشاء حساب موظفة استقبال</h2>
            <form onSubmit={createReception} style={{ display: 'grid', gap: 12 }}>
              <Field label="اسم الموظفة" value={staffForm.full_name} change={v => setStaffForm({ ...staffForm, full_name: v })} />
              <Field label="البريد الإلكتروني" type="email" value={staffForm.email} change={v => setStaffForm({ ...staffForm, email: v })} />
              <label>كلمة المرور
                <div className="password-field">
                  <input type={showPassword ? 'text' : 'password'} value={staffForm.password}
                    onChange={e => setStaffForm({ ...staffForm, password: e.target.value })} required minLength={8} />
                  <button type="button" className="icon-btn" onClick={() => setShowPassword(!showPassword)}>
                    {showPassword ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              </label>
              <button className="primary" disabled={busy}>إنشاء الحساب</button>
            </form>
          </div>
          <h2>حسابات الاستقبال</h2>
          <DataTable headers={['الاسم', 'الدور', 'الحالة', 'الإجراءات']}
            rows={staff.map(m => <>
              <td>{m.full_name}</td><td>استقبال</td><td>{m.active ? 'مفعّل' : 'متوقف'}</td>
              <td>
                <Action label="تعديل الاسم" onClick={() => editReceptionName(m)} />
                <Action label="تعديل البريد" onClick={() => updateReceptionEmail(m)} />
                <Action label="تغيير كلمة المرور" onClick={() => resetReceptionPassword(m)} />
                <Action label={m.active ? 'إيقاف الحساب' : 'تفعيل الحساب'} onClick={() => setReceptionActive(m, !m.active)} />
              </td>
            </>)} />
        </>}

        {page === 'reports' && admin && <>
          <Head title="التقارير والتصدير" sub="تقارير الطلاب والزيارات والحضور والحسابات" refresh={() => loadPageData()} />
          <div className="stats">
            <Stat icon={Users} title="الطلاب" value={students.length} hint="بيانات الطلاب المحملة" />
            <Stat icon={History} title="الزيارات" value={visits.length} hint="حتى آخر 500 زيارة" />
            <Stat icon={CalendarDays} title="سجلات الحضور" value={reportAttendance.length} hint="حتى آخر 5000 سجل" />
            <Stat icon={Wallet} title="المتبقي المالي" value={charges.reduce((sum,ch) => sum + Math.max(0,Number(ch.amount)-paymentAllocations.filter(a=>a.charge_id===ch.id).reduce((s,a)=>s+Number(a.amount),0)),0).toFixed(2)+' ج'} hint="حسب توزيع الدفعات" />
          </div>
          <div className="panel">
            <h2>تصدير التقارير إلى Excel</h2>
            <p className="muted">ملف واحد يحتوي على أوراق منفصلة للطلاب والزيارات والحضور والمستحقات والمدفوعات.</p>
            <button className="primary" onClick={exportReports}><Download size={16} /> تنزيل ملف التقارير</button>
          </div>
          <h2>ملخص المستحقات</h2>
          <DataTable headers={['الطالب','المستحق','المسدد','المتبقي','تاريخ الاستحقاق']}
            rows={charges.map(ch => {
              const paid=paymentAllocations.filter(a=>a.charge_id===ch.id).reduce((s,a)=>s+Number(a.amount),0);
              return <><td>{ch.students?.full_name || '—'}</td><td>{Number(ch.amount).toFixed(2)} ج</td><td>{paid.toFixed(2)} ج</td><td>{Math.max(0,Number(ch.amount)-paid).toFixed(2)} ج</td><td>{ch.due_date || '—'}</td></>;
            })} />
        </>}
        {page === 'finance' && admin && <>
          <Head title="الحسابات والمدفوعات" sub="تسجيل المقبوضات ومراجعة السجلات" refresh={loadFinance} />
          <div className="panel">
            <h2>إنشاء الاشتراكات الشهرية</h2>
            <p className="muted">يُستخدم مبلغ الاشتراك المحدد في ملف كل طالب. يمكنك إنشاء شهر أو عدة شهور مقدمًا، مع تخطي الشهور المسجلة بالفعل.</p>
            <div style={{display:'flex',gap:10,flexWrap:'wrap',alignItems:'end',marginBottom:16}}>
              <label>شهر البداية<input type="month" value={billingMonth} onChange={e=>setBillingMonth(e.target.value)} /></label>
              <label>عدد الشهور مقدمًا<input type="number" min="1" max="24" value={billingCount} onChange={e=>setBillingCount(e.target.value)} /></label>
              <button type="button" className="primary" disabled={busy} onClick={generateMonthlyCharges}>إنشاء المستحقات</button>
            </div>
            <h2>إضافة مستحق على طالب</h2>
            <form onSubmit={addCharge} style={{ display: 'grid', gap: 12 }}>
              <label>الطالب
                <select required value={chargeForm.student_id} onChange={e => setChargeForm({ ...chargeForm, student_id: e.target.value })}>
                  <option value="">اختر الطالب</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.full_name} - {s.student_code}</option>)}
                </select>
              </label>
              <Field label="نوع المستحق" value={chargeForm.charge_type} change={v => setChargeForm({ ...chargeForm, charge_type: v })} />
              <Field label="المبلغ بالجنيه" type="number" value={chargeForm.amount} change={v => setChargeForm({ ...chargeForm, amount: v })} />
              <Field label="تاريخ الاستحقاق" type="date" value={chargeForm.due_date} change={v => setChargeForm({ ...chargeForm, due_date: v })} />
              <label>الحالة
                <select value={chargeForm.status} onChange={e => setChargeForm({ ...chargeForm, status: e.target.value })}>
                  <option value="unpaid">غير مدفوع</option>
                  <option value="paid">مدفوع</option>
                  <option value="partial">مدفوع جزئياً</option>
                  <option value="cancelled">ملغي</option>
                </select>
              </label>
              <button className="primary" disabled={busy}>إضافة المستحق</button>
            </form>
          </div>
          <div className="panel">
            <h2>تسجيل دفعة نقدية</h2>
            <form onSubmit={addPayment} style={{ display: 'grid', gap: 12 }}>
              <label>الطالب
                <select required value={paymentForm.student_id} onChange={e => setPaymentForm({ ...paymentForm, student_id: e.target.value })}>
                  <option value="">اختر الطالب</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.full_name} - {s.student_code}</option>)}
                </select>
              </label>
              <Field label="المبلغ بالجنيه" type="number" value={paymentForm.amount} change={v => setPaymentForm({ ...paymentForm, amount: v })} />
              <Field label="ملاحظات" value={paymentForm.notes} change={v => setPaymentForm({ ...paymentForm, notes: v })} required={false} />
              <button className="primary" disabled={busy}>تسجيل الدفعة</button>
            </form>
          </div>
          <div className="panel">
            <h2>توزيع دفعة على مستحق</h2>
            <form onSubmit={allocatePayment} style={{ display: 'grid', gap: 12 }}>
              <label>الدفعة
                <select required value={allocationForm.payment_id} onChange={e => setAllocationForm({ ...allocationForm, payment_id: e.target.value, charge_id: '' })}>
                  <option value="">اختر دفعة</option>
                  {payments.filter(p => Number(p.amount) - paymentAllocations.filter(a => a.payment_id === p.id).reduce((s,a) => s + Number(a.amount),0) > 0.0001).map(p => <option key={p.id} value={p.id}>{p.students?.full_name || 'طالب'} — {Number(p.amount).toFixed(2)} ج — {dateText(p.paid_at)}</option>)}
                </select>
              </label>
              <label>المستحق
                <select required value={allocationForm.charge_id} onChange={e => setAllocationForm({ ...allocationForm, charge_id: e.target.value })}>
                  <option value="">اختر مستحقًا</option>
                  {charges.filter(ch => {
                    const pay = payments.find(p => p.id === allocationForm.payment_id);
                    const remaining = Number(ch.amount) - paymentAllocations.filter(a => a.charge_id === ch.id).reduce((s,a) => s + Number(a.amount),0);
                    return pay && ch.student_id === pay.student_id && remaining > 0.0001 && !['cancelled'].includes(String(ch.status).toLowerCase());
                  }).map(ch => <option key={ch.id} value={ch.id}>{ch.charge_type} — متبقي {(Number(ch.amount)-paymentAllocations.filter(a=>a.charge_id===ch.id).reduce((s,a)=>s+Number(a.amount),0)).toFixed(2)} ج</option>)}
                </select>
              </label>
              <Field label="المبلغ المراد توزيعه" type="number" value={allocationForm.amount} change={v => setAllocationForm({ ...allocationForm, amount: v })} />
              <button className="primary" disabled={busy}>تأكيد التوزيع</button>
            </form>
          </div>
          <div className="stats">
            <Stat icon={Wallet} title="إجمالي المقبوضات" value={payments.reduce((sum,p) => sum + Number(p.amount || 0),0).toFixed(2) + ' ج'} hint="كل الدفعات المسجلة" />
            <Stat icon={BookOpen} title="إجمالي المستحقات" value={charges.reduce((sum,ch) => sum + Number(ch.amount || 0),0).toFixed(2) + ' ج'} hint="كل الرسوم المسجلة" />
            <Stat icon={UserCheck} title="المتبقي على الطلاب" value={charges.reduce((sum,ch) => sum + Math.max(0,Number(ch.amount || 0) - paymentAllocations.filter(a => a.charge_id === ch.id).reduce((s,a) => s + Number(a.amount || 0),0)),0).toFixed(2) + ' ج'} hint="حسب التوزيعات المسجلة" />
            <Stat icon={Wallet} title="دفعات غير موزعة" value={payments.reduce((sum,p) => sum + Math.max(0,Number(p.amount || 0) - paymentAllocations.filter(a => a.payment_id === p.id).reduce((s,a) => s + Number(a.amount || 0),0)),0).toFixed(2) + ' ج'} hint="رصيد لم يخصص لمستحق" />
          </div>
          <h2>المدفوعات المسجلة</h2>
          <DataTable headers={['الطالب', 'المبلغ', 'التاريخ', 'ملاحظات', 'الإجراءات']}
            rows={payments.map(p => <>
              <td>{p.students?.full_name || '—'}</td><td>{Number(p.amount).toFixed(2)} ج</td>
              <td>{dateText(p.paid_at)}</td><td>{p.notes || '—'}</td><td><Action label="تعديل" onClick={() => editPayment(p)} /><Action label="حذف" danger onClick={() => deletePayment(p)} /></td>
            </>)} />
          <h2>المستحقات</h2>
          <DataTable headers={['الطالب', 'الشهر / النوع', 'قيمة المستحق', 'المسدد', 'المتبقي', 'تاريخ الاستحقاق', 'الحالة', 'الإجراءات']}
            rows={charges.map(ch => {
              const paid = paymentAllocations.filter(a => a.charge_id === ch.id).reduce((s,a) => s + Number(a.amount),0);
              const remaining = Math.max(0, Number(ch.amount) - paid);
              return <>
                <td>{ch.students?.full_name || '—'}</td><td>{ch.billing_month ? ch.billing_month.slice(0,7) : (ch.charge_type || '—')}</td>
                <td>{Number(ch.amount).toFixed(2)} ج</td><td>{paid.toFixed(2)} ج</td><td>{remaining.toFixed(2)} ج</td>
                <td>{ch.due_date || '—'}</td><td>{remaining <= 0.0001 ? 'مدفوع' : paid > 0 ? 'مدفوع جزئياً' : ch.status || 'غير مدفوع'}</td><td><Action label="تعديل" onClick={() => editCharge(ch)} /><Action label="حذف" danger onClick={() => deleteCharge(ch)} /></td>
              </>;
            })} />
          <p className="muted">يتم تحديث المتبقي بناءً على التوزيعات المسجلة. تُنشأ الاشتراكات الشهرية من القسم أعلاه، وتظهر حالة كل شهر حسب الدفعات الموزعة عليه.</p>
        </>}
      </div>
    </main>
  </div>;
}

function dateText(value) {
  return value ? new Date(value).toLocaleString('ar-EG') : '—';
}

function Head({ title, sub, refresh }) {
  return <div className="section-head">
    <div><h1>{title}</h1><p>{sub}</p></div>
    {refresh && <button className="secondary" onClick={refresh}><RefreshCw size={16} /> تحديث</button>}
  </div>;
}

function Field({ label, value, change, type = 'text', required = true }) {
  return <label>{label}
    <input type={type} value={value ?? ''} onChange={e => change(e.target.value)} required={required} />
  </label>;
}

function SearchBox({ query, setQuery }) {
  return <div className="toolbar"><div className="search">
    <Search size={18} />
    <input value={query} onChange={e => setQuery(e.target.value)} placeholder="بحث..." />
  </div></div>;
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
  return <div className="table-wrap"><table>
    <thead><tr>{headers.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
    <tbody>{rows.length ? rows.map((r, i) => <tr key={i}>{r}</tr>) :
      <tr><td colSpan={headers.length} className="empty">لا توجد بيانات لعرضها.</td></tr>}</tbody>
  </table></div>;
}

function Stat({ icon: Icon, title, value, hint }) {
  return <div className="stat">
    <div className="stat-icon"><Icon /></div>
    <div><small>{title}</small><strong>{value}</strong><p>{hint}</p></div>
  </div>;
}

function Action({ label, onClick, danger = false }) {
  return <button className="text-btn" style={danger ? { color: '#c0392b' } : undefined} onClick={onClick}>
    {label}
  </button>;
}

function QRCodeCanvas({ value }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current && value) QRCode.toCanvas(ref.current, value, { width: 220, margin: 2 }, () => {});
  }, [value]);
  return <canvas ref={ref} />;
}

function Scanner({ onScan, result, setResult }) {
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
            await onScan(token);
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
