import { Badge, type BadgeTone } from '@/components/ui/Badge'

export type MatchPhase = 'waiting' | 'starting' | 'live' | 'reconnecting' | 'completed' | 'error'

export interface MatchStatusIndicatorProps {
  phase: MatchPhase
  label?: string
  className?: string
}

const PHASE_META: Record<MatchPhase, { label: string; tone: BadgeTone }> = {
  waiting: { label: 'Waiting for opponent', tone: 'neutral' },
  starting: { label: 'Match starting', tone: 'primary' },
  live: { label: 'Match live', tone: 'accent' },
  reconnecting: { label: 'Reconnecting', tone: 'warning' },
  completed: { label: 'Match complete', tone: 'secondary' },
  error: { label: 'Match interrupted', tone: 'danger' },
}

export function MatchStatusIndicator({ phase, label, className }: MatchStatusIndicatorProps) {
  const meta = PHASE_META[phase]
  return (
    <Badge tone={meta.tone} size="md" dot role="status" className={className}>
      {label ?? meta.label}
    </Badge>
  )
}
