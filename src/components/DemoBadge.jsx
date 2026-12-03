import { FlaskConical } from 'lucide-react';
import { USE_MOCK } from '../services/api';

export function DemoBadge() {
  if (!USE_MOCK) return null;

  return (
    <span
      className="demo-indicator"
      title="Running with local sample data (VITE_USE_MOCK=true)"
    >
      <FlaskConical size={14} aria-hidden="true" />
      <span>Demo mode</span>
    </span>
  );
}
