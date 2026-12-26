import type { ReactNode, SVGProps } from 'react'

export type IconName =
  | 'overview'
  | 'duel'
  | 'leaderboard'
  | 'profile'
  | 'design'
  | 'menu'
  | 'close'
  | 'chevronDown'
  | 'chevronRight'
  | 'check'
  | 'checkCircle'
  | 'alert'
  | 'info'
  | 'trophy'
  | 'timer'
  | 'wifi'
  | 'wifiOff'
  | 'refresh'
  | 'arrowRight'
  | 'spark'
  | 'users'
  | 'swords'
  | 'crown'
  | 'bolt'
  | 'code'
  | 'flask'
  | 'globe'

const ICON_GLYPHS: Record<IconName, ReactNode> = {
  overview: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" />
    </>
  ),
  duel: (
    <>
      <path d="m9 6-5 6 5 6" />
      <path d="m15 6 5 6-5 6" />
      <path d="M12 9v6" />
    </>
  ),
  leaderboard: (
    <>
      <path d="M5 20v-7" />
      <path d="M12 20V4" />
      <path d="M19 20V9" />
      <path d="M3 20h18" />
    </>
  ),
  profile: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20.5c.8-3.6 3.7-5.7 7.5-5.7s6.7 2.1 7.5 5.7" />
    </>
  ),
  design: (
    <>
      <path d="m12 3 9 5-9 5-9-5 9-5Z" />
      <path d="m3 12 9 5 9-5" />
      <path d="m3 16 9 5 9-5" />
    </>
  ),
  menu: (
    <>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </>
  ),
  close: (
    <>
      <path d="m6 6 12 12" />
      <path d="M18 6 6 18" />
    </>
  ),
  chevronDown: <path d="m6 9 6 6 6-6" />,
  chevronRight: <path d="m9 6 6 6-6 6" />,
  check: <path d="m5 12.5 4.5 4.5L19 7" />,
  checkCircle: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12.3 2.4 2.4 4.6-5" />
    </>
  ),
  alert: (
    <>
      <path d="M10.3 4 2.7 17.1A2 2 0 0 0 4.4 20h15.2a2 2 0 0 0 1.7-2.9L13.7 4a2 2 0 0 0-3.4 0Z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <path d="M12 8h.01" />
    </>
  ),
  trophy: (
    <>
      <path d="M8 21h8" />
      <path d="M12 17v4" />
      <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
      <path d="M7 6H4v1a3 3 0 0 0 3 3" />
      <path d="M17 6h3v1a3 3 0 0 1-3 3" />
    </>
  ),
  timer: (
    <>
      <circle cx="12" cy="13.5" r="7.5" />
      <path d="M12 9.5v4l2.5 2.5" />
      <path d="M9.5 2.5h5" />
    </>
  ),
  wifi: (
    <>
      <path d="M4.5 12.5a10.5 10.5 0 0 1 15 0" />
      <path d="M8 16a5.7 5.7 0 0 1 8 0" />
      <path d="M10.8 19.2a1.7 1.7 0 0 1 2.4 0" />
      <circle cx="12" cy="20" r=".6" fill="currentColor" stroke="none" />
    </>
  ),
  wifiOff: (
    <>
      <path d="m3 3 18 18" />
      <path d="M4.5 12.5a10.5 10.5 0 0 1 4.7-2.6" />
      <path d="M13.8 10.2a10.4 10.4 0 0 1 5.7 2.3" />
      <path d="M8 16a5.7 5.7 0 0 1 2.6-1.4" />
      <path d="M12.7 15.2A5.7 5.7 0 0 1 16 16" />
      <path d="M10.8 19.2a1.7 1.7 0 0 1 2.4 0" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 11a8 8 0 0 0-14.6-4.4L4 8" />
      <path d="M4 4v4h4" />
      <path d="M4 13a8 8 0 0 0 14.6 4.4L20 16" />
      <path d="M20 20v-4h-4" />
    </>
  ),
  arrowRight: (
    <>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </>
  ),
  spark: <path d="m12 3 2.2 6.1L20 11l-5.8 1.9L12 19l-2.2-6.1L4 11l5.8-1.9L12 3Z" />,
  users: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.8 20c.6-3.3 3-5.3 6.2-5.3s5.6 2 6.2 5.3" />
      <path d="M16 5.2a3.5 3.5 0 0 1 0 6.6" />
      <path d="M17.5 14.9c2 .6 3.3 2.3 3.7 5.1" />
    </>
  ),
  swords: (
    <>
      <path d="M5 3l3.5.7L19 14.2" />
      <path d="M19 3l-3.5.7L5 14.2" />
      <path d="M14.5 17.5 19 13" />
      <path d="M9.5 17.5 5 13" />
      <path d="M4 17l3 3" />
      <path d="M20 17l-3 3" />
    </>
  ),
  crown: (
    <>
      <path d="m3 8 4.5 3L12 4l4.5 7L21 8l-2 11H5L3 8Z" />
      <path d="M5 19h14" />
    </>
  ),
  bolt: <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />,
  code: (
    <>
      <path d="m8 8-4 4 4 4" />
      <path d="m16 8 4 4-4 4" />
      <path d="m14 5-4 14" />
    </>
  ),
  flask: (
    <>
      <path d="M9 3h6" />
      <path d="M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3" />
      <path d="M7.5 15h9" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <ellipse cx="12" cy="12" rx="4" ry="9" />
    </>
  ),
}

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: IconName
  size?: number
  strokeWidth?: number
}

/**
 * Decorative line icons by default. Pass `aria-label` + `aria-hidden={false}`
 * only when an icon carries meaning without adjacent text.
 */
export function Icon({ name, size = 20, strokeWidth = 1.8, className, ...rest }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
      {...rest}
    >
      {ICON_GLYPHS[name]}
    </svg>
  )
}
