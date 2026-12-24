import { Phone, PhoneOff } from 'lucide-react';
import { getTelLink } from '../utils/formatters';

export function CallButton({ phone, phoneInfo, compact = false }) {
  const href = getTelLink(phoneInfo || phone);

  if (!href) {
    return (
      <span
        className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-400"
        title="Missing or invalid phone number"
      >
        <PhoneOff className="h-3.5 w-3.5" />
        {!compact && 'No Phone'}
      </span>
    );
  }

  return (
    <a
      href={href}
      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-400"
      title={`Call ${phone || href.replace('tel:', '')}`}
    >
      <Phone className="h-3.5 w-3.5" />
      <span>{compact ? 'Call' : `Call`}</span>
    </a>
  );
}
