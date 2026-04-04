'use client';
import { useRouter } from 'next/navigation';

const MONTHS = [
  { value: '', label: 'All months' },
  { value: '1',  label: 'January'   },
  { value: '2',  label: 'February'  },
  { value: '3',  label: 'March'     },
  { value: '4',  label: 'April'     },
  { value: '5',  label: 'May'       },
  { value: '6',  label: 'June'      },
  { value: '7',  label: 'July'      },
  { value: '8',  label: 'August'    },
  { value: '9',  label: 'September' },
  { value: '10', label: 'October'   },
  { value: '11', label: 'November'  },
  { value: '12', label: 'December'  },
];

const sel: React.CSSProperties = {
  padding: '8px 36px 8px 14px',
  borderRadius: 10,
  background: 'rgba(255,255,255,0.07)',
  border: '0.5px solid rgba(255,255,255,0.15)',
  color: '#fff',
  fontSize: 14,
  fontWeight: 600,
  cursor: 'pointer',
  outline: 'none',
  appearance: 'none',
  WebkitAppearance: 'none',
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='rgba(255,255,255,0.4)' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E")`,
  backgroundRepeat: 'no-repeat',
  backgroundPosition: 'right 12px center',
  minWidth: 120,
};

interface Props {
  years: number[];
  currentYear: number;
  currentMonth: number | null;
}

export default function PeriodSelector({ years, currentYear, currentMonth }: Props) {
  const router = useRouter();

  function navigate(year: number, month: string) {
    const params = new URLSearchParams();
    params.set('year', String(year));
    if (month) params.set('month', month);
    router.push(`/reports?${params.toString()}`);
  }

  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
      {/* Year dropdown */}
      <div style={{ position: 'relative' }}>
        <label style={{ position: 'absolute', top: -16, left: 2, fontSize: 9, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)' }}>YEAR</label>
        <select
          value={currentYear}
          onChange={e => navigate(parseInt(e.target.value), currentMonth ? String(currentMonth) : '')}
          style={sel}
        >
          {years.map(y => (
            <option key={y} value={y} style={{ background: '#0F0F18', color: '#fff' }}>{y}</option>
          ))}
        </select>
      </div>

      {/* Month dropdown */}
      <div style={{ position: 'relative' }}>
        <label style={{ position: 'absolute', top: -16, left: 2, fontSize: 9, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)' }}>MONTH</label>
        <select
          value={currentMonth ? String(currentMonth) : ''}
          onChange={e => navigate(currentYear, e.target.value)}
          style={sel}
        >
          {MONTHS.map(m => (
            <option key={m.value} value={m.value} style={{ background: '#0F0F18', color: '#fff' }}>{m.label}</option>
          ))}
        </select>
      </div>
    </div>
  );
}
