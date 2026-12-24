export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getSessionLabel(dayNumber, sessionType) {
  return `Day ${dayNumber} - ${sessionType}`;
}

export function sortSessions(sessions = []) {
  return [...sessions].sort((a, b) => {
    if (a.dayNumber !== b.dayNumber) return a.dayNumber - b.dayNumber;
    const order = { Morning: 0, Afternoon: 1 };
    return (order[a.sessionType] ?? 2) - (order[b.sessionType] ?? 2);
  });
}

export function getTelLink(phoneInfoOrRaw) {
  if (phoneInfoOrRaw && typeof phoneInfoOrRaw === 'object') {
    return phoneInfoOrRaw.isValid ? `tel:${phoneInfoOrRaw.e164}` : null;
  }
  const raw = String(phoneInfoOrRaw || '').trim();
  if (!raw) return null;
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `tel:+91${digits}`;
  if (digits.length >= 10 && digits.length <= 15) return `tel:+${digits}`;
  return null;
}

export function statusBadgeClass(status) {
  switch (status) {
    case 'Present':
    case 'Active':
    case 'ACTIVE':
    case 'Finalized':
    case 'DELIVERED':
      return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200';
    case 'Absent':
    case 'DISABLED':
      return 'bg-rose-50 text-rose-700 ring-1 ring-rose-200';
    case 'In Progress':
    case 'Pending':
    case 'Draft':
      return 'bg-amber-50 text-amber-700 ring-1 ring-amber-200';
    case 'Completed':
    case 'Not Started':
    case 'READ':
      return 'bg-slate-100 text-slate-700 ring-1 ring-slate-200';
    case 'Archived':
      return 'bg-navy-50 text-navy-700 ring-1 ring-navy-200';
    default:
      return 'bg-slate-100 text-slate-600 ring-1 ring-slate-200';
  }
}
