import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Briefcase,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  FileCheck2,
  IndianRupee,
  KeyRound,
  Lock,
  Plus,
  QrCode,
  ShieldCheck,
  Target,
  UserCheck,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react';
import { ActorRole } from '../../types/customers';
import { useDeviceClass } from '../../context/DeviceViewportContext';
import {
  CommissionRecord,
  LeaveRequest,
  OffboardingTask,
  StaffDocument,
  StaffProfile,
} from '../../types/employees';
import { useEmployeesModule } from '../../hooks/useEmployeesModule';
import { formatDateTime, formatRupeesFromPaise } from '../../utils/formatters';

interface EmployeesModuleHostProps {
  employees: ReturnType<typeof useEmployeesModule>;
  role: ActorRole;
  onOpenReports: () => void;
}

export function EmployeesModuleHost({
  employees,
  role,
  onOpenReports,
}: EmployeesModuleHostProps) {
  const {
    state,
    activeTab,
    setActiveTab,
    dirSection,
    setDirSection,
    paySection,
    setPaySection,
    docSection,
    setDocSection,
    selectedStaffUid,
    setSelectedStaffUid,
    metrics,
    helpers,
    handlers,
  } = employees;

  const [staffSearch, setStaffSearch] = useState('');
  const [mobileStaffDetail, setMobileStaffDetail] = useState(false);
  const device = useDeviceClass();
  const isMobile = device === 'mobile';

  // Staff Create / Edit Modal
  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [editingStaffUid, setEditingStaffUid] = useState<string | undefined>(undefined);
  const [fName, setFName] = useState('');
  const [fRoleTitle, setFRoleTitle] = useState('Counter Executive');
  const [fRoleBadge, setFRoleBadge] = useState<StaffProfile['roleBadge']>('CASHIER');
  const [fPhone, setFPhone] = useState('+91 98400 00000');
  const [fShift, setFShift] = useState('09:00 AM – 06:00 PM');
  const [fPin, setFPin] = useState('1099');
  const [fBase, setFBase] = useState('16000');
  const [fHra, setFHra] = useState('2500');
  const [fAllow, setFAllow] = useState('1500');
  const [fPf, setFPf] = useState('1000');
  const [fEmergency, setFEmergency] = useState('');

  // QR / PIN Attendance Modal
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinStaffUid, setPinStaffUid] = useState(state.staff[0]?.uid || '');
  const [pinKind, setPinKind] = useState<'CLOCK_IN' | 'CLOCK_OUT'>('CLOCK_IN');
  const [pinCodeInput, setPinCodeInput] = useState('');

  // Leave Modal & Accrual Modal
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [lvStaffUid, setLvStaffUid] = useState(state.staff[1]?.uid || state.staff[0]?.uid || '');
  const [lvType, setLvType] = useState<LeaveRequest['leaveType']>('CASUAL');
  const [lvDays, setLvDays] = useState('1');
  const [lvDates, setLvDates] = useState('19 Dec 2026');
  const [lvReason, setLvReason] = useState('');

  const [accrualModalOpen, setAccrualModalOpen] = useState(false);
  const [accStaffUid, setAccStaffUid] = useState(state.staff[0]?.uid || '');
  const [accDays, setAccDays] = useState('1.5');
  const [accReason, setAccReason] = useState('Monthly Dec 2026 earned leave accrual');

  // Payroll Draft / Pay / Advance Modals
  const [draftPayModalOpen, setDraftPayModalOpen] = useState(false);
  const [dpStaffUid, setDpStaffUid] = useState(state.staff[3]?.uid || state.staff[0]?.uid || '');
  const [dpWorkedDays, setDpWorkedDays] = useState('26');
  const [dpUnpaidDays, setDpUnpaidDays] = useState('0');

  const [payOutUid, setPayOutUid] = useState<string | null>(null);
  const [payOutMode, setPayOutMode] = useState<'BANK_TRANSFER' | 'CASH' | 'UPI'>('BANK_TRANSFER');
  const [payOutRef, setPayOutRef] = useState('');

  const [advanceModalOpen, setAdvanceModalOpen] = useState(false);
  const [advStaffUid, setAdvStaffUid] = useState(state.staff[3]?.uid || state.staff[0]?.uid || '');
  const [advAmount, setAdvAmount] = useState('2500');
  const [advReason, setAdvReason] = useState('');
  const [advCashNow, setAdvCashNow] = useState(true);

  // Commission / Target Modals
  const [commModalOpen, setCommModalOpen] = useState(false);
  const [cmStaffUid, setCmStaffUid] = useState(state.staff[1]?.uid || state.staff[0]?.uid || '');
  const [cmKind, setCmKind] = useState<CommissionRecord['kind']>('SALE_COMMISSION');
  const [cmBillNo, setCmBillNo] = useState('INV-2026-4109');
  const [cmSale, setCmSale] = useState('8500');
  const [cmAmt, setCmAmt] = useState('425');
  const [cmNote, setCmNote] = useState('');

  const [targetModalOpen, setTargetModalOpen] = useState(false);
  const [tgStaffUid, setTgStaffUid] = useState(state.staff[4]?.uid || state.staff[0]?.uid || '');
  const [tgTarget, setTgTarget] = useState('350000');
  const [tgAchieved, setTgAchieved] = useState('240000');
  const [tgBonus, setTgBonus] = useState('2000');

  // Document / Offboarding / F&F Modals
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [docStaffUid, setDocStaffUid] = useState(state.staff[0]?.uid || '');
  const [docType, setDocType] = useState<StaffDocument['docType']>('FSSAI_CERT');
  const [docFile, setDocFile] = useState('');

  const [offModalOpen, setOffModalOpen] = useState(false);
  const [offStaffUid, setOffStaffUid] = useState(state.staff[5]?.uid || state.staff[0]?.uid || '');
  const [offOwner, setOffOwner] = useState<OffboardingTask['ownerModule']>('Branches');
  const [offTitle, setOffTitle] = useState('');

  const [fnfModalOpen, setFnfModalOpen] = useState(false);
  const [fnfStaffUid, setFnfStaffUid] = useState(state.staff[5]?.uid || state.staff[0]?.uid || '');
  const [fnfProRata, setFnfProRata] = useState('18500');
  const [fnfLeaveEncash, setFnfLeaveEncash] = useState('4200');
  const [fnfIncentives, setFnfIncentives] = useState('1500');
  const [fnfAdvanceDeduct, setFnfAdvanceDeduct] = useState('0');

  const selectedStaff = useMemo(
    () => state.staff.find((s) => s.uid === selectedStaffUid) || state.staff[0],
    [selectedStaffUid, state.staff],
  );

  const filteredStaff = useMemo(() => {
    const q = staffSearch.trim().toLowerCase();
    return state.staff.filter(
      (s) =>
        !q ||
        `${s.fullName} ${s.empCode} ${s.roleTitle} ${s.phone} ${s.roleBadge}`
          .toLowerCase()
          .includes(q),
    );
  }, [staffSearch, state.staff]);

  const openEditStaff = (s: StaffProfile) => {
    setEditingStaffUid(s.uid);
    setFName(s.fullName);
    setFRoleTitle(s.roleTitle);
    setFRoleBadge(s.roleBadge);
    setFPhone(s.phone);
    setFShift(s.shiftSlot);
    setFPin(s.pinCode);
    setFBase(String(Math.round(s.baseSalaryPaise / 100)));
    setFHra(String(Math.round(s.hraPaise / 100)));
    setFAllow(String(Math.round(s.shiftAllowancePaise / 100)));
    setFPf(String(Math.round(s.pfDeductionPaise / 100)));
    setFEmergency(s.emergencyContact);
    setStaffModalOpen(true);
  };

  const openCreateStaff = () => {
    setEditingStaffUid(undefined);
    setFName('');
    setFRoleTitle('Counter Executive');
    setFRoleBadge('CASHIER');
    setFPhone('+91 9840');
    setFShift('09:00 AM – 06:00 PM');
    setFPin(String(1010 + state.staff.length));
    setFBase('16500');
    setFHra('2500');
    setFAllow('1500');
    setFPf('1000');
    setFEmergency('');
    setStaffModalOpen(true);
  };

  const handleSaveStaff = (e: FormEvent) => {
    e.preventDefault();
    if (!fName.trim()) return;
    handlers.saveStaffProfile({
      uid: editingStaffUid,
      fullName: fName,
      roleTitle: fRoleTitle,
      roleBadge: fRoleBadge,
      phone: fPhone,
      shiftSlot: fShift,
      pinCode: fPin,
      baseSalaryRupees: Number(fBase) || 0,
      hraRupees: Number(fHra) || 0,
      shiftAllowanceRupees: Number(fAllow) || 0,
      pfDeductionRupees: Number(fPf) || 0,
      emergencyContact: fEmergency,
    });
    setStaffModalOpen(false);
  };

  const handlePinPunchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const ok = handlers.recordPunch({
      staffUid: pinStaffUid,
      kind: pinKind,
      method: 'QR_PIN',
      pinEntered: pinCodeInput.trim(),
    });
    if (ok) {
      setPinModalOpen(false);
      setPinCodeInput('');
    }
  };

  return (
    <div className="p-6 max-w-[1440px] mx-auto space-y-6">
      {/* ═══════════════════ SUB-MODULE 1: OVERVIEW ═══════════════════ */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                Employees & Shift Operations Overview
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Anna Nagar East roster — live attendance punches, leave balances, payroll readiness, and sales incentives
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  const st = state.staff[0];
                  setPinStaffUid(st?.uid || '');
                  setPinCodeInput('');
                  setPinModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white whitespace-nowrap"
              >
                <QrCode className="w-3.5 h-3.5" /> QR / PIN Clock-In
              </button>
              <button
                type="button"
                onClick={openCreateStaff}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <UserPlus className="w-3.5 h-3.5" /> Add Staff
              </button>
              <button
                type="button"
                onClick={onOpenReports}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 whitespace-nowrap"
              >
                Productivity Reports <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* 4-Column KPI Strip (All 8 Overview Functions) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Branch Staff & Availability</div>
              <div className="mt-1.5 text-2xl font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                {metrics.activeStaffCount}{' '}
                <span className="text-sm font-normal text-emerald-700 dark:text-emerald-400">
                  ({metrics.availabilityPct}% avail)
                </span>
              </div>
              <div className="mt-2 text-xs text-slate-500">
                {metrics.presentTodayCount} present · {metrics.absentTodayCount} absent · {metrics.onDutyNowCount} on duty now
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Attendance Attention & Leaves</div>
              <div className="mt-1.5 text-2xl font-mono tabular-nums font-bold text-amber-700 dark:text-amber-400">
                {metrics.attentionCount}{' '}
                <span className="text-sm font-normal text-slate-500">
                  / {metrics.pendingLeavesCount} leaves
                </span>
              </div>
              <div className="mt-2 text-xs text-slate-500">
                Late punches, unpunched evening shift & pending approvals
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Payroll Readiness (Dec 2026)</div>
              <div className="mt-1.5 text-2xl font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                {metrics.finalizedPayrollCount} / {state.payLines.length}
              </div>
              <div className="mt-2 text-xs text-slate-500">
                {metrics.draftPayrollCount} draft waiting Supervisor lock
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Approved Incentives Snapshot</div>
              <div className="mt-1.5 text-2xl font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                {formatRupeesFromPaise(metrics.totalIncentivesPaise)}
              </div>
              <div className="mt-2 text-xs text-slate-500">
                {metrics.pendingAttributionCount} sales attribution pending review
              </div>
            </div>
          </div>

          {/* 2-Column Split: On-Duty Floor Roster + Pending HR Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h2 className="text-sm font-semibold">Live On-Duty Staff Board ({metrics.onDutyNowCount})</h2>
                <button
                  type="button"
                  onClick={() => {
                    setDirSection('attendance');
                    setActiveTab('directory_attendance');
                  }}
                  className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                >
                  Attendance Board <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.staff.map((st) => {
                  const status = helpers.staffClockStatus(st.uid);
                  return (
                    <div
                      key={st.uid}
                      className="px-4 py-3 flex items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {st.fullName}{' '}
                          <span className="font-mono font-normal text-slate-500">· {st.empCode}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {st.roleTitle} · {st.shiftSlot} · PIN{' '}
                          <span className="font-mono">{st.pinCode}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={`text-xs font-medium ${
                            status === 'ON_DUTY'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : status === 'CLOCKED_OUT'
                                ? 'text-slate-500'
                                : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {status.replace(/_/g, ' ')}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handlers.recordPunch({
                              staffUid: st.uid,
                              kind: status === 'ON_DUTY' ? 'CLOCK_OUT' : 'CLOCK_IN',
                              method: 'DESKTOP',
                            })
                          }
                          className="px-2.5 py-1 rounded text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                        >
                          {status === 'ON_DUTY' ? 'Clock Out' : 'Clock In'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-sm font-semibold">
                Pending Leave, Attribution & Offboarding
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.leaves
                  .filter((l) => l.state === 'PENDING')
                  .map((l) => (
                    <div key={l.uid} className="p-4 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-amber-700 dark:text-amber-400">
                          Leave Request · {l.leaveCode}
                        </span>
                        <span className="font-mono text-slate-600 dark:text-slate-300">
                          {l.days}d {l.leaveType}
                        </span>
                      </div>
                      <div className="text-xs text-slate-700 dark:text-slate-200">
                        {l.staffName} — {l.dateRangeLabel} ({l.reason})
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handlers.reviewLeaveRequest(l.uid, 'APPROVED')}
                          className="px-2.5 py-1 rounded text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white"
                        >
                          Approve Leave
                        </button>
                        <button
                          type="button"
                          onClick={() => handlers.reviewLeaveRequest(l.uid, 'REJECTED')}
                          className="px-2.5 py-1 rounded text-xs font-medium border border-slate-200 dark:border-slate-700"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}

                {state.commissions
                  .filter((c) => c.attributionState === 'PENDING_REVIEW')
                  .map((c) => (
                    <div key={c.uid} className="p-4 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-blue-700 dark:text-blue-400">
                          Sales Attribution · {c.sourceBillNo}
                        </span>
                        <span className="font-mono tabular-nums font-semibold">
                          {formatRupeesFromPaise(c.commissionPaise)}
                        </span>
                      </div>
                      <div className="text-xs text-slate-700 dark:text-slate-200">
                        {c.staffName} — {c.note}
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handlers.reviewAttribution(c.uid, 'APPROVED')}
                          className="px-2.5 py-1 rounded text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                        >
                          Approve Incentive
                        </button>
                        <button
                          type="button"
                          onClick={() => handlers.reviewAttribution(c.uid, 'DISPUTED')}
                          className="px-2.5 py-1 rounded text-xs font-medium border border-slate-200 dark:border-slate-700"
                        >
                          Dispute
                        </button>
                      </div>
                    </div>
                  ))}

                {metrics.pendingOffboardingCount > 0 && (
                  <div className="p-4 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {metrics.pendingOffboardingCount} Exit Clearance Checks Open
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Divya Bharathi (On Notice) — Cash & Admin clearances
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setDocSection('offboarding');
                        setActiveTab('documents_offboarding');
                      }}
                      className="px-2.5 py-1 rounded text-xs font-medium border border-slate-200 dark:border-slate-700"
                    >
                      Open Checklist
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════ SUB-MODULE 2: STAFF DIRECTORY, ATTENDANCE & LEAVE ═══════════════════ */}
      {activeTab === 'directory_attendance' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
              {(
                [
                  { id: 'directory', label: `Staff Directory (${state.staff.length})` },
                  { id: 'attendance', label: `Attendance & QR/PIN (${metrics.onDutyNowCount} on duty)` },
                  { id: 'leave', label: `Leave Management (${metrics.pendingLeavesCount} pending)` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setDirSection(t.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    dirSection === t.id
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              {dirSection === 'directory' && (
                <button
                  type="button"
                  onClick={openCreateStaff}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                >
                  <UserPlus className="w-3.5 h-3.5" /> Add Staff Profile
                </button>
              )}
              {dirSection === 'attendance' && (
                <button
                  type="button"
                  onClick={() => setPinModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                >
                  <QrCode className="w-3.5 h-3.5" /> QR / PIN Kiosk Punch
                </button>
              )}
              {dirSection === 'leave' && (
                <>
                  <button
                    type="button"
                    onClick={() => setAccrualModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <Plus className="w-3.5 h-3.5" /> Credit Leave Accrual
                  </button>
                  <button
                    type="button"
                    onClick={() => setLeaveModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                  >
                    <CalendarDays className="w-3.5 h-3.5" /> Apply Leave
                  </button>
                </>
              )}
            </div>
          </div>

          {dirSection === 'directory' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {(!isMobile || !mobileStaffDetail) && (
              <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="p-3 border-b border-slate-200 dark:border-slate-800">
                  <input
                    type="text"
                    value={staffSearch}
                    onChange={(e) => setStaffSearch(e.target.value)}
                    placeholder="Search staff name, code, phone, role..."
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                  />
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredStaff.map((s) => (
                    <button
                      key={s.uid}
                      type="button"
                      onClick={() => {
                        setSelectedStaffUid(s.uid);
                        if (isMobile) setMobileStaffDetail(true);
                      }}
                      className={`w-full px-4 py-3 text-left flex items-center justify-between gap-3 transition-colors ${
                        selectedStaff?.uid === s.uid
                          ? 'bg-blue-50/70 dark:bg-blue-950/30'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {s.fullName}{' '}
                          <span className="font-mono font-normal text-slate-500">· {s.empCode}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                          {s.roleTitle} · Role: {s.roleBadge} · {s.phone}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono tabular-nums text-xs font-semibold">
                          {formatRupeesFromPaise(
                            s.baseSalaryPaise + s.hraPaise + s.shiftAllowancePaise,
                          )}
                          /mo
                        </div>
                        <div
                          className={`text-[11px] font-medium ${
                            s.employmentState === 'ACTIVE'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : s.employmentState === 'ON_NOTICE'
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-slate-400'
                          }`}
                        >
                          {s.employmentState.replace(/_/g, ' ')}
                        </div>
                      </div>
                      {isMobile && <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />}
                    </button>
                  ))}
                </div>
              </div>
              )}

              {selectedStaff && (!isMobile || mobileStaffDetail) && (
                <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
                  {isMobile && (
                    <button
                      type="button"
                      onClick={() => setMobileStaffDetail(false)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Back to Staff List ({filteredStaff.length})
                    </button>
                  )}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                        {selectedStaff.fullName}
                      </h2>
                      <p className="text-xs text-slate-500">
                        {selectedStaff.empCode} · {selectedStaff.roleTitle} · Assignment: {selectedStaff.roleBadge}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openEditStaff(selectedStaff)}
                      className="px-2.5 py-1 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      Edit / Pay Structure
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <span className="text-slate-500 block">Phone</span>
                      <span className="font-mono">{selectedStaff.phone}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Shift Slot</span>
                      <span>{selectedStaff.shiftSlot}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">QR/PIN Attendance Code</span>
                      <span className="font-mono font-semibold">{selectedStaff.pinCode}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Leave Balance</span>
                      <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                        {helpers.leaveBalanceDays(selectedStaff.uid)} days
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Joined Date</span>
                      <span>{selectedStaff.joinedDateLabel}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Emergency Contact</span>
                      <span>{selectedStaff.emergencyContact || '—'}</span>
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">
                      Monthly Salary Structure
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Basic Pay</span>
                      <span className="font-mono tabular-nums">{formatRupeesFromPaise(selectedStaff.baseSalaryPaise)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">HRA + Shift Allowance</span>
                      <span className="font-mono tabular-nums">
                        {formatRupeesFromPaise(selectedStaff.hraPaise + selectedStaff.shiftAllowancePaise)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">PF / Statutory Deduction</span>
                      <span className="font-mono tabular-nums text-rose-600">
                        −{formatRupeesFromPaise(selectedStaff.pfDeductionPaise)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    {selectedStaff.employmentState === 'ACTIVE' ? (
                      <button
                        type="button"
                        onClick={() => handlers.setStaffEmploymentState(selectedStaff.uid, 'INACTIVE')}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400"
                      >
                        Deactivate Profile
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handlers.setStaffEmploymentState(selectedStaff.uid, 'ACTIVE')}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-700 text-white"
                      >
                        Reactivate Staff
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {dirSection === 'attendance' && (
            <div className="space-y-4">
              {/* Period Summary Table */}
              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
                  Attendance Board & Period Worked Summary
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="py-2.5 px-4 font-medium">Staff Member</th>
                        <th className="py-2.5 px-4 font-medium">Shift Slot</th>
                        <th className="py-2.5 px-4 font-medium">Current Status</th>
                        <th className="py-2.5 px-4 font-medium text-right">MTD Worked Days</th>
                        <th className="py-2.5 px-4 font-medium text-right">Quick Punch</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {state.staff.map((st) => {
                        const status = helpers.staffClockStatus(st.uid);
                        const punchCount = state.punches.filter((p) => p.staffUid === st.uid).length;
                        return (
                          <tr key={st.uid}>
                            <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                              {st.fullName} · <span className="font-mono text-slate-500">{st.empCode}</span>
                            </td>
                            <td className="py-3 px-4 text-slate-500">{st.shiftSlot}</td>
                            <td className="py-3 px-4">
                              <span
                                className={`font-medium ${
                                  status === 'ON_DUTY'
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : status === 'CLOCKED_OUT'
                                      ? 'text-slate-500'
                                      : 'text-amber-700 dark:text-amber-400'
                                }`}
                              >
                                {status.replace(/_/g, ' ')}
                              </span>
                            </td>
                            <td className="py-3 px-4 font-mono tabular-nums text-right">
                              {Math.min(26, 22 + punchCount)} / 26 days
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  handlers.recordPunch({
                                    staffUid: st.uid,
                                    kind: status === 'ON_DUTY' ? 'CLOCK_OUT' : 'CLOCK_IN',
                                    method: 'DESKTOP',
                                  })
                                }
                                className="px-2.5 py-1 rounded text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
                              >
                                {status === 'ON_DUTY' ? 'Clock Out' : 'Clock In'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Punch Log */}
              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
                  Today Punch Events ({state.punches.length})
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.punches.slice(0, 12).map((p) => (
                    <div key={p.uid} className="px-4 py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">{p.staffName}</span> ·{' '}
                        <span
                          className={
                            p.kind === 'CLOCK_IN'
                              ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                              : 'text-slate-600 dark:text-slate-300 font-medium'
                          }
                        >
                          {p.kind}
                        </span>{' '}
                        ({p.method}) {p.isLate && <span className="text-amber-700 font-semibold">· LATE</span>} —{' '}
                        <span className="text-slate-500">{p.note}</span>
                      </div>
                      <span className="font-mono text-[11px] text-slate-400">
                        {formatDateTime(p.eventMs)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {dirSection === 'leave' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
                  Staff Leave Balance Ledger
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.staff.map((st) => (
                    <div key={st.uid} className="px-4 py-3 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-medium text-slate-900 dark:text-slate-100">{st.fullName}</div>
                        <div className="text-[11px] text-slate-500">{st.roleTitle}</div>
                      </div>
                      <span className="font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                        {helpers.leaveBalanceDays(st.uid)} days left
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
                  Leave Requests & Supervisor Approvals ({state.leaves.length})
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.leaves.map((lv) => (
                    <div key={lv.uid} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {lv.staffName} · <span className="font-mono font-normal">{lv.leaveCode}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {lv.leaveType} ({lv.days}d) · {lv.dateRangeLabel} — {lv.reason}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {lv.state === 'PENDING' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handlers.reviewLeaveRequest(lv.uid, 'APPROVED')}
                              className="px-2.5 py-1 rounded text-xs font-semibold bg-emerald-700 text-white"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => handlers.reviewLeaveRequest(lv.uid, 'REJECTED')}
                              className="px-2.5 py-1 rounded text-xs font-medium border border-slate-200 dark:border-slate-700"
                            >
                              Reject
                            </button>
                          </>
                        ) : (
                          <span
                            className={`font-medium ${
                              lv.state === 'APPROVED'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-rose-600'
                            }`}
                          >
                            {lv.state} {lv.reviewedBy ? `· ${lv.reviewedBy}` : ''}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══════════════════ SUB-MODULE 3: PAYROLL & INCENTIVES ═══════════════════ */}
      {activeTab === 'payroll_incentives' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setPaySection('payroll')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  paySection === 'payroll'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Salary, Payroll Lock & Advances ({state.payLines.length})
              </button>
              <button
                type="button"
                onClick={() => setPaySection('incentives')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  paySection === 'incentives'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Targets, Commissions & Return Adjustments ({state.commissions.length})
              </button>
            </div>
            <div className="flex items-center gap-2">
              {paySection === 'payroll' ? (
                <>
                  <button
                    type="button"
                    onClick={() => setAdvanceModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <IndianRupee className="w-3.5 h-3.5" /> Salary Advance
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraftPayModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                  >
                    <Plus className="w-3.5 h-3.5" /> Generate Payroll Draft
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setTargetModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <Target className="w-3.5 h-3.5" /> Set Sales Target
                  </button>
                  <button
                    type="button"
                    onClick={() => setCommModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                  >
                    <Award className="w-3.5 h-3.5" /> Log Commission / Clawback
                  </button>
                </>
              )}
            </div>
          </div>

          {paySection === 'payroll' && (
            <div className="space-y-5">
              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
                  December 2026 Payroll Register (Locking posts recognized payroll obligation to Expenses)
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="py-2.5 px-4 font-medium">Payroll Code</th>
                        <th className="py-2.5 px-4 font-medium">Employee</th>
                        <th className="py-2.5 px-4 font-medium text-right">Worked</th>
                        <th className="py-2.5 px-4 font-medium text-right">Gross + Inc</th>
                        <th className="py-2.5 px-4 font-medium text-right">Deduct + Adv</th>
                        <th className="py-2.5 px-4 font-medium text-right">Net Payable</th>
                        <th className="py-2.5 px-4 font-medium">Status</th>
                        <th className="py-2.5 px-4 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {state.payLines.map((p) => (
                        <tr key={p.uid} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="py-3 px-4 font-mono">{p.payrollCode}</td>
                          <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100">
                            {p.staffName}
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums text-right">
                            {p.workedDays}d {p.unpaidLeaveDays > 0 ? `(-${p.unpaidLeaveDays} LOP)` : ''}
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums text-right">
                            {formatRupeesFromPaise(p.baseGrossPaise + p.incentivesPaise)}
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums text-right text-rose-600">
                            −{formatRupeesFromPaise(p.statutoryDeductionPaise + p.advanceRecoveryPaise)}
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums text-right font-bold">
                            {formatRupeesFromPaise(p.netPayPaise)}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`font-medium ${
                                p.state === 'PAID'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : p.state === 'FINALIZED'
                                    ? 'text-blue-700 dark:text-blue-400'
                                    : 'text-amber-700 dark:text-amber-400'
                              }`}
                            >
                              {p.state}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            {p.state === 'DRAFT' && (
                              <button
                                type="button"
                                onClick={() => handlers.finalizePayrollLock(p.uid)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                              >
                                <Lock className="w-3 h-3" /> Finalize & Lock
                              </button>
                            )}
                            {p.state === 'FINALIZED' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setPayOutUid(p.uid);
                                  setPayOutRef('');
                                }}
                                className="px-2.5 py-1 rounded text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white"
                              >
                                Mark Paid
                              </button>
                            )}
                            {p.state === 'PAID' && (
                              <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
                                {p.paymentMode} · {p.paymentRef}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Active Salary Advances */}
              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
                  Salary Advances & Payroll Recovery ({state.advances.length})
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.advances.map((a) => (
                    <div key={a.uid} className="px-4 py-3 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-mono font-semibold">{a.advanceCode}</span> · {a.staffName} —{' '}
                        <span className="text-slate-500">{a.reason}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono tabular-nums font-semibold">
                          {formatRupeesFromPaise(a.amountPaise)}
                        </span>
                        <span className="text-[11px] font-medium text-blue-700 dark:text-blue-400">
                          {a.state.replace(/_/g, ' ')}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {paySection === 'incentives' && (
            <div className="space-y-5">
              {/* Target Achievement Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {state.targets.map((t) => {
                  const pct = Math.round((t.achievedPaise / Math.max(1, t.targetPaise)) * 100);
                  return (
                    <div
                      key={t.uid}
                      className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">{t.staffName}</span>
                        <span
                          className={`font-mono font-bold ${
                            pct >= 100 ? 'text-emerald-700 dark:text-emerald-400' : 'text-blue-700 dark:text-blue-400'
                          }`}
                        >
                          {pct}%
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${pct >= 100 ? 'bg-emerald-600' : 'bg-blue-600'}`}
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
                        <span>{formatRupeesFromPaise(t.achievedPaise)}</span>
                        <span>Goal {formatRupeesFromPaise(t.targetPaise)}</span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Bonus on target hit: <span className="font-mono font-semibold">{formatRupeesFromPaise(t.bonusOnHitPaise)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Commission & Return Adjustment Ledger */}
              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
                  Sales Commissions, Bonus Approvals & Return Commission Clawbacks
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="py-2.5 px-4 font-medium">Ref</th>
                        <th className="py-2.5 px-4 font-medium">Staff & Kind</th>
                        <th className="py-2.5 px-4 font-medium">Source Bill / Note</th>
                        <th className="py-2.5 px-4 font-medium text-right">Commission Delta</th>
                        <th className="py-2.5 px-4 font-medium">Attribution</th>
                        <th className="py-2.5 px-4 font-medium text-right">Review</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {state.commissions.map((c) => (
                        <tr key={c.uid}>
                          <td className="py-3 px-4 font-mono">{c.commCode}</td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-900 dark:text-slate-100">{c.staffName}</div>
                            <div className="text-[11px] text-slate-500">{c.kind.replace(/_/g, ' ')}</div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-mono text-blue-700 dark:text-blue-400">{c.sourceBillNo}</div>
                            <div className="text-[11px] text-slate-500">{c.note}</div>
                          </td>
                          <td
                            className={`py-3 px-4 font-mono tabular-nums text-right font-semibold ${
                              c.kind === 'RETURN_CLAWBACK'
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-emerald-700 dark:text-emerald-400'
                            }`}
                          >
                            {c.kind === 'RETURN_CLAWBACK' ? '−' : '+'}
                            {formatRupeesFromPaise(c.commissionPaise)}
                          </td>
                          <td className="py-3 px-4 font-medium">{c.attributionState.replace(/_/g, ' ')}</td>
                          <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                            {c.attributionState === 'PENDING_REVIEW' ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handlers.reviewAttribution(c.uid, 'APPROVED')}
                                  className="px-2 py-1 rounded text-xs font-semibold bg-emerald-700 text-white"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handlers.reviewAttribution(c.uid, 'DISPUTED')}
                                  className="px-2 py-1 rounded text-xs font-medium border border-slate-200 dark:border-slate-700"
                                >
                                  Dispute
                                </button>
                              </>
                            ) : (
                              <span className="text-[11px] text-slate-400">Reviewed</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══════════════════ SUB-MODULE 4: DOCUMENTS, TIMELINE & OFFBOARDING ═══════════════════ */}
      {activeTab === 'documents_offboarding' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setDocSection('documents')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  docSection === 'documents'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Document Index & Employment Timeline ({state.documents.length})
              </button>
              <button
                type="button"
                onClick={() => setDocSection('offboarding')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  docSection === 'offboarding'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Offboarding Clearances & F&F Settlement ({metrics.pendingOffboardingCount} open)
              </button>
            </div>
            <div className="flex items-center gap-2">
              {docSection === 'documents' ? (
                <button
                  type="button"
                  onClick={() => setDocModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                >
                  <FileCheck2 className="w-3.5 h-3.5" /> Index Staff Document
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setOffModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Clearance Task
                  </button>
                  <button
                    type="button"
                    onClick={() => setFnfModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
                  >
                    <UserMinus className="w-3.5 h-3.5" /> Record Full & Final
                  </button>
                </>
              )}
            </div>
          </div>

          {docSection === 'documents' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
                  Staff KYC, FSSAI & Bank Document Index
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.documents.map((d) => (
                    <div key={d.uid} className="px-4 py-3 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {d.staffName} · {d.docType.replace(/_/g, ' ')}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500">{d.fileName}</div>
                      </div>
                      <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                        {d.verified ? 'Verified' : 'Indexed'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
                  Employment Lifecycle Timeline ({state.timeline.length})
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.timeline.map((ev) => (
                    <div key={ev.uid} className="p-3.5 text-xs">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">{ev.title}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{ev.detail}</div>
                      <div className="text-[10px] font-mono text-slate-400 mt-1">
                        {formatDateTime(ev.eventMs)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {docSection === 'offboarding' && (
            <div className="space-y-5">
              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
                  Cross-Module Offboarding Clearance Checklist
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.offboarding.map((t) => (
                    <div key={t.uid} className="px-4 py-3 flex items-center justify-between gap-4 text-xs">
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {t.staffName} · <span className="text-blue-700 dark:text-blue-400">{t.ownerModule}</span>
                        </div>
                        <div className="text-[11px] text-slate-500">{t.taskTitle}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handlers.toggleExitClearance(t.uid)}
                        className={`px-3 py-1 rounded-md text-xs font-semibold ${
                          t.cleared
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-800'
                            : 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        }`}
                      >
                        {t.cleared ? `Cleared · ${t.clearedBy || 'OK'}` : 'Sign Off Clearance'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
                  Recorded Full & Final (F&F) Settlements ({state.settlements.length})
                </div>
                {state.settlements.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">
                    No F&F settlements recorded yet. Complete clearances and click "Record Full & Final" to compute exit payout.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {state.settlements.map((f) => (
                      <div key={f.uid} className="px-4 py-3 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-semibold">
                            {f.settlementCode} · {f.staffName}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            Pro-rata {formatRupeesFromPaise(f.proRataSalaryPaise)} + Leave{' '}
                            {formatRupeesFromPaise(f.leaveEncashmentPaise)} + Inc{' '}
                            {formatRupeesFromPaise(f.pendingIncentivesPaise)} − Adv{' '}
                            {formatRupeesFromPaise(f.advanceDeductionPaise)}
                          </div>
                        </div>
                        <div className="font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                          Net {formatRupeesFromPaise(f.netPayablePaise)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══════════════════ MODALS ═══════════════════ */}

      {/* Add / Edit Staff & Salary Structure Modal */}
      {staffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleSaveStaff}
            className="w-full max-w-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">
                {editingStaffUid ? 'Edit Staff Profile & Salary Structure' : 'Onboard Branch Staff Member'}
              </h3>
              <button type="button" onClick={() => setStaffModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Full Name</label>
                  <input
                    type="text"
                    value={fName}
                    onChange={(e) => setFName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Role Badge</label>
                  <select
                    value={fRoleBadge}
                    onChange={(e) => setFRoleBadge(e.target.value as any)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="SUPERVISOR">Supervisor</option>
                    <option value="CASHIER">Cashier</option>
                    <option value="BAKER">Baker</option>
                    <option value="CHEF">Pastry Chef</option>
                    <option value="FLOOR">Floor Server</option>
                    <option value="DELIVERY">Delivery Rider</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Designation Title</label>
                  <input
                    type="text"
                    value={fRoleTitle}
                    onChange={(e) => setFRoleTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Phone</label>
                  <input
                    type="text"
                    value={fPhone}
                    onChange={(e) => setFPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Shift Slot</label>
                  <input
                    type="text"
                    value={fShift}
                    onChange={(e) => setFShift(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">4-Digit Attendance PIN</label>
                  <input
                    type="text"
                    maxLength={4}
                    value={fPin}
                    onChange={(e) => setFPin(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="block font-medium mb-1">Base (₹)</label>
                  <input
                    type="number"
                    value={fBase}
                    onChange={(e) => setFBase(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">HRA (₹)</label>
                  <input
                    type="number"
                    value={fHra}
                    onChange={(e) => setFHra(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Shift (₹)</label>
                  <input
                    type="number"
                    value={fAllow}
                    onChange={(e) => setFAllow(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">PF Ded (₹)</label>
                  <input
                    type="number"
                    value={fPf}
                    onChange={(e) => setFPf(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Emergency Contact</label>
                <input
                  type="text"
                  value={fEmergency}
                  onChange={(e) => setFEmergency(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setStaffModalOpen(false)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
              >
                Save Staff
              </button>
            </div>
          </form>
        </div>
      )}

      {/* QR / PIN Kiosk Modal */}
      {pinModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handlePinPunchSubmit}
            className="w-full max-w-sm bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">QR / 4-Digit Staff PIN Attendance</h3>
              <button type="button" onClick={() => setPinModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Select Staff</label>
                <select
                  value={pinStaffUid}
                  onChange={(e) => setPinStaffUid(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {state.staff.map((s) => (
                    <option key={s.uid} value={s.uid}>
                      {s.fullName} (PIN: {s.pinCode})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Punch Type</label>
                <select
                  value={pinKind}
                  onChange={(e) => setPinKind(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="CLOCK_IN">Clock In (Start Shift)</option>
                  <option value="CLOCK_OUT">Clock Out (End Shift)</option>
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Enter 4-Digit PIN</label>
                <input
                  type="password"
                  maxLength={4}
                  value={pinCodeInput}
                  onChange={(e) => setPinCodeInput(e.target.value)}
                  placeholder="Enter staff PIN"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-center tracking-[0.4em]"
                  required
                />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPinModalOpen(false)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
              >
                Verify & Punch
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Apply Leave Modal */}
      {leaveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handlers.applyLeave({
                staffUid: lvStaffUid,
                leaveType: lvType,
                days: Number(lvDays) || 1,
                dateRangeLabel: lvDates,
                reason: lvReason,
              });
              setLeaveModalOpen(false);
              setLvReason('');
            }}
            className="w-full max-w-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Apply Staff Leave</h3>
              <button type="button" onClick={() => setLeaveModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Employee</label>
                <select
                  value={lvStaffUid}
                  onChange={(e) => setLvStaffUid(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {state.staff.map((s) => (
                    <option key={s.uid} value={s.uid}>
                      {s.fullName} ({helpers.leaveBalanceDays(s.uid)}d balance)
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Leave Type</label>
                  <select
                    value={lvType}
                    onChange={(e) => setLvType(e.target.value as any)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="CASUAL">Casual Leave (CL)</option>
                    <option value="SICK">Sick Leave (SL)</option>
                    <option value="UNPAID">Unpaid (LOP)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Days</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    value={lvDays}
                    onChange={(e) => setLvDays(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Dates</label>
                <input
                  type="text"
                  value={lvDates}
                  onChange={(e) => setLvDates(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Reason</label>
                <input
                  type="text"
                  value={lvReason}
                  onChange={(e) => setLvReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  required
                />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLeaveModalOpen(false)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
              >
                Submit Request
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Leave Accrual Modal */}
      {accrualModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handlers.accrueLeave(accStaffUid, Number(accDays) || 1, accReason);
              setAccrualModalOpen(false);
            }}
            className="w-full max-w-sm bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Post Leave Accrual Credit</h3>
              <button type="button" onClick={() => setAccrualModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Employee</label>
                <select
                  value={accStaffUid}
                  onChange={(e) => setAccStaffUid(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {state.staff.map((s) => (
                    <option key={s.uid} value={s.uid}>
                      {s.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Credit Days (+)</label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={accDays}
                  onChange={(e) => setAccDays(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Accrual Reason</label>
                <input
                  type="text"
                  value={accReason}
                  onChange={(e) => setAccReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAccrualModalOpen(false)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
              >
                Credit Leave
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Generate Payroll Draft Modal */}
      {draftPayModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handlers.postSalaryDraft({
                staffUid: dpStaffUid,
                periodLabel: 'Dec 2026',
                workedDays: Number(dpWorkedDays) || 26,
                unpaidLeaveDays: Number(dpUnpaidDays) || 0,
              });
              setDraftPayModalOpen(false);
            }}
            className="w-full max-w-sm bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Generate Payroll Draft Preview</h3>
              <button type="button" onClick={() => setDraftPayModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Employee</label>
                <select
                  value={dpStaffUid}
                  onChange={(e) => setDpStaffUid(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {state.staff.map((s) => (
                    <option key={s.uid} value={s.uid}>
                      {s.fullName} ({s.empCode})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Worked Days (of 26)</label>
                  <input
                    type="number"
                    min={0}
                    max={31}
                    value={dpWorkedDays}
                    onChange={(e) => setDpWorkedDays(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Unpaid Leave (LOP)</label>
                  <input
                    type="number"
                    min={0}
                    max={26}
                    value={dpUnpaidDays}
                    onChange={(e) => setDpUnpaidDays(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDraftPayModalOpen(false)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
              >
                Compute Draft
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Mark Payroll Paid Modal */}
      {payOutUid && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-sm bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Disburse Finalized Salary</h3>
              <button type="button" onClick={() => setPayOutUid(null)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Disbursement Mode</label>
                <select
                  value={payOutMode}
                  onChange={(e) => setPayOutMode(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="BANK_TRANSFER">Bank NEFT / Salary Account</option>
                  <option value="UPI">UPI Transfer</option>
                  <option value="CASH">Cash Drawer (Posts Live Cash Out)</option>
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">UTR / Voucher Ref</label>
                <input
                  type="text"
                  value={payOutRef}
                  onChange={(e) => setPayOutRef(e.target.value)}
                  placeholder="HDFC-SAL-1209"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPayOutUid(null)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  handlers.markPayrollPaid(payOutUid, payOutMode, payOutRef);
                  setPayOutUid(null);
                }}
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white"
              >
                Confirm Paid
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Salary Advance Modal */}
      {advanceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handlers.requestSalaryAdvance(advStaffUid, Number(advAmount) || 0, advReason, advCashNow);
              setAdvanceModalOpen(false);
              setAdvReason('');
            }}
            className="w-full max-w-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Approve Salary Advance</h3>
              <button type="button" onClick={() => setAdvanceModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Staff Member</label>
                <select
                  value={advStaffUid}
                  onChange={(e) => setAdvStaffUid(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {state.staff.map((s) => (
                    <option key={s.uid} value={s.uid}>
                      {s.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Advance Amount (₹)</label>
                <input
                  type="number"
                  min={100}
                  value={advAmount}
                  onChange={(e) => setAdvAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  required
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Reason</label>
                <input
                  type="text"
                  value={advReason}
                  onChange={(e) => setAdvReason(e.target.value)}
                  placeholder="Recovered in next payroll cycle"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  required
                />
              </div>
              <label className="flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={advCashNow}
                  onChange={(e) => setAdvCashNow(e.target.checked)}
                />
                <span>Disburse immediately from active Cash Handling drawer</span>
              </label>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAdvanceModalOpen(false)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
              >
                Approve Advance
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Commission / Bonus / Return Clawback Modal */}
      {commModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handlers.recordCommissionOrBonus({
                staffUid: cmStaffUid,
                sourceBillNo: cmBillNo,
                saleRupees: Number(cmSale) || 0,
                commissionRupees: Number(cmAmt) || 0,
                kind: cmKind,
                note: cmNote,
              });
              setCommModalOpen(false);
              setCmNote('');
            }}
            className="w-full max-w-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Record Commission, Bonus or Return Adjustment</h3>
              <button type="button" onClick={() => setCommModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Staff Member</label>
                  <select
                    value={cmStaffUid}
                    onChange={(e) => setCmStaffUid(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    {state.staff.map((s) => (
                      <option key={s.uid} value={s.uid}>
                        {s.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Entry Kind</label>
                  <select
                    value={cmKind}
                    onChange={(e) => setCmKind(e.target.value as any)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="SALE_COMMISSION">Sale Commission</option>
                    <option value="BONUS">Target / Spot Bonus</option>
                    <option value="RETURN_CLAWBACK">Return Commission Clawback (−)</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Source Bill / Return Ref</label>
                  <input
                    type="text"
                    value={cmBillNo}
                    onChange={(e) => setCmBillNo(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Commission Amount (₹)</label>
                  <input
                    type="number"
                    min={1}
                    value={cmAmt}
                    onChange={(e) => setCmAmt(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Note</label>
                <input
                  type="text"
                  value={cmNote}
                  onChange={(e) => setCmNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCommModalOpen(false)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
              >
                Save Incentive
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Set Sales Target Modal */}
      {targetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handlers.saveSalesTarget(
                tgStaffUid,
                Number(tgTarget) || 0,
                Number(tgAchieved) || 0,
                Number(tgBonus) || 0,
              );
              setTargetModalOpen(false);
            }}
            className="w-full max-w-sm bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Configure Monthly Sales Target</h3>
              <button type="button" onClick={() => setTargetModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Staff Member</label>
                <select
                  value={tgStaffUid}
                  onChange={(e) => setTgStaffUid(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {state.staff.map((s) => (
                    <option key={s.uid} value={s.uid}>
                      {s.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Monthly Target (₹)</label>
                <input
                  type="number"
                  value={tgTarget}
                  onChange={(e) => setTgTarget(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Achieved MTD (₹)</label>
                  <input
                    type="number"
                    value={tgAchieved}
                    onChange={(e) => setTgAchieved(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Hit Bonus (₹)</label>
                  <input
                    type="number"
                    value={tgBonus}
                    onChange={(e) => setTgBonus(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTargetModalOpen(false)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
              >
                Save Target
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Index Staff Document Modal */}
      {docModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handlers.addStaffDocument(docStaffUid, docType, docFile);
              setDocModalOpen(false);
              setDocFile('');
            }}
            className="w-full max-w-sm bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Index Staff Document</h3>
              <button type="button" onClick={() => setDocModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Employee</label>
                <select
                  value={docStaffUid}
                  onChange={(e) => setDocStaffUid(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {state.staff.map((s) => (
                    <option key={s.uid} value={s.uid}>
                      {s.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Document Type</label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="AADHAAR_KYC">Aadhaar KYC</option>
                  <option value="FSSAI_CERT">FSSAI Food Handler Cert</option>
                  <option value="BANK_PASSBOOK">Bank Passbook / IFSC</option>
                  <option value="OFFER_LETTER">Signed Offer Letter</option>
                  <option value="POLICE_VERIFICATION">Police Verification</option>
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">File Reference</label>
                <input
                  type="text"
                  value={docFile}
                  onChange={(e) => setDocFile(e.target.value)}
                  placeholder="e.g. fssai_cert_2026.pdf"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  required
                />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDocModalOpen(false)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
              >
                Index Document
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Offboarding Task Modal */}
      {offModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handlers.addOffboardingTask(offStaffUid, offOwner, offTitle);
              setOffModalOpen(false);
              setOffTitle('');
            }}
            className="w-full max-w-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Add Offboarding Clearance Task</h3>
              <button type="button" onClick={() => setOffModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Staff Member</label>
                  <select
                    value={offStaffUid}
                    onChange={(e) => setOffStaffUid(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    {state.staff.map((s) => (
                      <option key={s.uid} value={s.uid}>
                        {s.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Owning Module</label>
                  <select
                    value={offOwner}
                    onChange={(e) => setOffOwner(e.target.value as any)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="Administration">Administration</option>
                    <option value="Cash Handling">Cash Handling</option>
                    <option value="Assets & Maintenance">Assets & Maintenance</option>
                    <option value="Branches">Branches</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Clearance Description</label>
                <input
                  type="text"
                  value={offTitle}
                  onChange={(e) => setOffTitle(e.target.value)}
                  placeholder="e.g. Return uniform apron & branch ID card"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  required
                />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOffModalOpen(false)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
              >
                Add Clearance
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Full & Final Settlement Modal */}
      {fnfModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handlers.recordFullFinalSettlement({
                staffUid: fnfStaffUid,
                proRataRupees: Number(fnfProRata) || 0,
                leaveEncashRupees: Number(fnfLeaveEncash) || 0,
                incentivesRupees: Number(fnfIncentives) || 0,
                advanceDeductRupees: Number(fnfAdvanceDeduct) || 0,
              });
              setFnfModalOpen(false);
            }}
            className="w-full max-w-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Full & Final (F&F) Exit Settlement</h3>
              <button type="button" onClick={() => setFnfModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Exiting Staff Member</label>
                <select
                  value={fnfStaffUid}
                  onChange={(e) => setFnfStaffUid(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {state.staff.map((s) => (
                    <option key={s.uid} value={s.uid}>
                      {s.fullName} ({s.employmentState})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Pro-Rata Salary (₹)</label>
                  <input
                    type="number"
                    value={fnfProRata}
                    onChange={(e) => setFnfProRata(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Leave Encashment (₹)</label>
                  <input
                    type="number"
                    value={fnfLeaveEncash}
                    onChange={(e) => setFnfLeaveEncash(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Pending Incentives (₹)</label>
                  <input
                    type="number"
                    value={fnfIncentives}
                    onChange={(e) => setFnfIncentives(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Advance Recovery (−₹)</label>
                  <input
                    type="number"
                    value={fnfAdvanceDeduct}
                    onChange={(e) => setFnfAdvanceDeduct(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <span className="font-medium">Computed Net F&F Payable</span>
                <span className="font-mono tabular-nums text-base font-bold text-emerald-700 dark:text-emerald-400">
                  {formatRupeesFromPaise(
                    Math.max(
                      0,
                      Math.round(
                        ((Number(fnfProRata) || 0) +
                          (Number(fnfLeaveEncash) || 0) +
                          (Number(fnfIncentives) || 0) -
                          (Number(fnfAdvanceDeduct) || 0)) *
                          100,
                      ),
                    ),
                  )}
                </span>
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFnfModalOpen(false)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
              >
                Record & Close Staff Exit
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
