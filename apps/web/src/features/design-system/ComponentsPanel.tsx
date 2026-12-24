import { useState } from 'react'
import { Avatar, type AvatarSize, type AvatarStatus } from '@/components/ui/Avatar'
import { Badge, type BadgeTone } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Card, CardHeader } from '@/components/ui/Card'
import { Dropdown, type DropdownItem } from '@/components/ui/Dropdown'
import { Icon } from '@/components/ui/Icon'
import { IconButton } from '@/components/ui/IconButton'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { cx } from '@/utils/cx'
import { useToast } from '@/components/feedback/useToast'
import type { ToastTone } from '@/components/feedback/Toast.types'
import shared from './showcase.module.css'
import styles from './ComponentsPanel.module.css'

const AVATAR_SIZES: AvatarSize[] = ['xs', 'sm', 'md', 'lg', 'xl']
const AVATAR_PRESENCE: Array<{ name: string; status: AvatarStatus }> = [
  { name: 'Maya Chen', status: 'online' },
  { name: 'Arjun Patel', status: 'away' },
  { name: 'Sam Rivera', status: 'offline' },
]

const BADGE_SM: Array<{ label: string; tone: BadgeTone }> = [
  { label: 'Neutral', tone: 'neutral' },
  { label: 'Primary', tone: 'primary' },
  { label: 'Gold', tone: 'secondary' },
  { label: 'Live', tone: 'accent' },
  { label: 'Correct', tone: 'success' },
  { label: 'Streak', tone: 'warning' },
  { label: 'Incorrect', tone: 'danger' },
  { label: 'Info', tone: 'info' },
]

const BADGE_MD: Array<{ label: string; tone: BadgeTone }> = [
  { label: 'Phase 1', tone: 'primary' },
  { label: 'Foundation preview', tone: 'secondary' },
  { label: 'Match live', tone: 'accent' },
  { label: 'Answer locked', tone: 'success' },
]

export function ComponentsPanel() {
  const [modalOpen, setModalOpen] = useState(false)
  const { toast } = useToast()

  const notify = (title: string, tone: ToastTone = 'info', description?: string) => {
    toast({ title, description, tone })
  }

  const matchMenuItems: DropdownItem[] = [
    {
      id: 'profile',
      label: 'View player profile',
      description: 'Open the opponent profile preview',
      icon: 'profile',
      onSelect: () =>
        notify(
          'Profile selected',
          'info',
          'Selecting an item closes the menu and returns focus to its trigger.',
        ),
    },
    {
      id: 'share',
      label: 'Share match preview',
      description: 'Demo action — nothing is copied',
      icon: 'arrowRight',
      onSelect: () =>
        notify(
          'Match preview shared',
          'success',
          'This is a gallery demo; no clipboard or network action occurred.',
        ),
    },
    {
      id: 'rematch',
      label: 'Rematch',
      description: 'Unlocks after an official result',
      icon: 'duel',
      disabled: true,
      onSelect: () => undefined,
    },
    {
      id: 'leave',
      label: 'Leave duel preview',
      icon: 'close',
      tone: 'danger',
      onSelect: () =>
        notify(
          'Leave action previewed',
          'warning',
          'Destructive menu items use the danger tone with a clear text label.',
        ),
    },
  ]

  return (
    <div className={shared.stack}>
      <section aria-labelledby="gallery-buttons-heading" className={shared.group}>
        <div className={shared.groupHeader}>
          <p className={shared.eyebrow}>Actions</p>
          <h2 id="gallery-buttons-heading" className={shared.title}>
            Buttons
          </h2>
          <p className={shared.description}>
            One visual contract across four variants and three sizes; <code>IconButton</code> reuses
            it for square icon-only controls with a required accessible label. Loading keeps its
            label and sets <code>aria-busy</code>; disabled controls leave the tab order.
            Touch-first controls use the 44px medium or 52px large size.
          </p>
        </div>
        <Card padding="md">
          <div className={styles.buttonColumn}>
            <div className={shared.subsection}>
              <p className={shared.subLabel}>Variants</p>
              <div className={shared.row}>
                <Button
                  onClick={() =>
                    notify(
                      'Primary action',
                      'info',
                      'Arc Blue marks the one main action in a view.',
                    )
                  }
                >
                  Primary action
                </Button>
                <Button
                  variant="secondary"
                  onClick={() =>
                    notify('Secondary action', 'info', 'Neutral surface with a strong outline.')
                  }
                >
                  Secondary
                </Button>
                <Button
                  variant="ghost"
                  onClick={() =>
                    notify('Ghost action', 'info', 'Quiet action for toolbars and rows.')
                  }
                >
                  Ghost
                </Button>
                <Button
                  variant="danger"
                  onClick={() =>
                    notify(
                      'Destructive action preview',
                      'warning',
                      'Danger uses coral text and tint — reserved for destructive intent.',
                    )
                  }
                >
                  Destructive
                </Button>
              </div>
            </div>

            <div className={shared.subsection}>
              <p className={shared.subLabel}>Sizes, icons, loading & disabled</p>
              <div className={shared.row}>
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={<Icon name="duel" size={16} />}
                  onClick={() => notify('Small button', 'info')}
                >
                  Small
                </Button>
                <Button
                  size="md"
                  variant="secondary"
                  rightIcon={<Icon name="arrowRight" size={16} />}
                  onClick={() => notify('Medium button', 'info')}
                >
                  Medium
                </Button>
                <Button
                  size="lg"
                  variant="secondary"
                  onClick={() => notify('Large button', 'info')}
                >
                  Large
                </Button>
                <Button isLoading>Publishing…</Button>
                <Button variant="secondary" disabled>
                  Disabled
                </Button>
                <ButtonLink
                  to="/play"
                  variant="ghost"
                  rightIcon={<Icon name="arrowRight" size={16} />}
                >
                  Router-aware ButtonLink
                </ButtonLink>
                <IconButton
                  label="About icon button states"
                  icon={<Icon name="info" size={18} />}
                  variant="secondary"
                  onClick={() =>
                    notify(
                      'Icon button',
                      'info',
                      'Icon-only controls always carry an aria-label; the icon stays decorative.',
                    )
                  }
                />
              </div>
            </div>
          </div>
        </Card>
      </section>

      <section aria-labelledby="gallery-inputs-heading" className={shared.group}>
        <div className={shared.groupHeader}>
          <p className={shared.eyebrow}>Forms</p>
          <h2 id="gallery-inputs-heading" className={shared.title}>
            Inputs
          </h2>
          <p className={shared.description}>
            Labels are always visible and programmatically linked. Hints and errors connect through{' '}
            <code>aria-describedby</code>; errors also set <code>aria-invalid</code> and announce
            through <code>role=&quot;alert&quot;</code>.
          </p>
        </div>
        <Card padding="md">
          <div className={shared.fieldGrid}>
            <Input
              label="Display name"
              name="displayName"
              placeholder="Maya Chen"
              hint="Shown on leaderboards and in duels."
              leadingIcon={<Icon name="profile" size={16} />}
              autoComplete="off"
            />
            <Input
              label="Email address"
              name="email"
              type="email"
              placeholder="player@example.com"
              hint="Used to sign in once authentication ships."
              autoComplete="off"
            />
            <Input
              label="Duel code"
              name="duelCode"
              defaultValue="CHEM-7X"
              leadingIcon={<Icon name="duel" size={16} />}
              error="That duel code has expired. Check the code and try again."
            />
            <Input
              label="Player ID"
              name="playerId"
              defaultValue="SD-PREVIEW-001"
              hint="Assigned automatically when accounts are enabled."
              disabled
            />
            <Input
              label="Filter categories"
              name="categoryFilter"
              inputSize="sm"
              placeholder="Search categories…"
              leadingIcon={<Icon name="overview" size={14} />}
              hint="Compact 40px control for dense toolbars."
            />
          </div>
        </Card>
      </section>

      <section aria-labelledby="gallery-badges-heading" className={shared.group}>
        <div className={shared.groupHeader}>
          <p className={shared.eyebrow}>Identity</p>
          <h2 id="gallery-badges-heading" className={shared.title}>
            Badges & avatars
          </h2>
          <p className={shared.description}>
            Badges pair tonal fills with readable text and an optional dot. Avatars generate
            deterministic initials when no image exists and expose presence in text.
          </p>
        </div>
        <Card padding="md">
          <div className={shared.grid2}>
            <div className={shared.subsection}>
              <p className={shared.subLabel}>Badges · small</p>
              <div className={shared.rowTight}>
                {BADGE_SM.map((badge) => (
                  <Badge key={badge.label} tone={badge.tone}>
                    {badge.label}
                  </Badge>
                ))}
              </div>
              <p className={shared.subLabel}>Badges · medium with dot</p>
              <div className={shared.rowTight}>
                {BADGE_MD.map((badge) => (
                  <Badge key={badge.label} tone={badge.tone} size="md" dot>
                    {badge.label}
                  </Badge>
                ))}
              </div>
            </div>
            <div className={shared.subsection}>
              <p className={shared.subLabel}>Avatars · xs to xl</p>
              <div className={styles.metaRow}>
                {AVATAR_SIZES.map((size) => (
                  <Avatar key={size} name="Maya Chen" size={size} />
                ))}
              </div>
              <p className={shared.subLabel}>Presence</p>
              <div className={shared.row}>
                {AVATAR_PRESENCE.map((person) => (
                  <Avatar key={person.name} name={person.name} size="md" status={person.status} />
                ))}
              </div>
              <p className={shared.note}>
                Presence dots always include a visually hidden status label. Initials fall back
                cleanly when an image cannot load.
              </p>
            </div>
          </div>
        </Card>
      </section>

      <section aria-labelledby="gallery-cards-heading" className={shared.group}>
        <div className={shared.groupHeader}>
          <p className={shared.eyebrow}>Containers</p>
          <h2 id="gallery-cards-heading" className={shared.title}>
            Cards & progress
          </h2>
          <p className={shared.description}>
            Cards group one idea with a quiet border and controlled shadow. Progress bars accept
            server-driven values only; the indeterminate state is for unknown waits.
          </p>
        </div>
        <div className={shared.grid3}>
          <Card padding="md">
            <CardHeader
              eyebrow="Default"
              title="Calm surface"
              description="Ink surface, subtle border and a quiet inset highlight."
            />
            <p className={shared.note}>Use for standard grouped content inside the workspace.</p>
          </Card>
          <Card variant="raised" padding="md">
            <CardHeader
              eyebrow="Raised"
              title="Floating layer"
              description="Slightly lighter surface with a soft shadow for nested panels."
            />
            <p className={shared.note}>Use when a card sits on an inset arena or overlay.</p>
          </Card>
          <Card variant="accent" padding="md">
            <CardHeader
              eyebrow="Accent"
              title="Primary boundary"
              description="Arc Blue border for selected or highlighted summaries."
            />
            <p className={shared.note}>Use sparingly — one highlighted card per view.</p>
          </Card>
        </div>
        <Card padding="md">
          <div className={shared.progressStack}>
            <ProgressBar label="Weekly XP goal" value={72} showValue />
            <ProgressBar
              label="Season ladder"
              value={1280}
              max={2000}
              tone="secondary"
              showValue
              valueFormatter={(value, max) =>
                `${value.toLocaleString('en-US')} / ${max.toLocaleString('en-US')} XP`
              }
            />
            <ProgressBar label="Syncing match snapshot (indeterminate)" tone="accent" />
          </div>
        </Card>
      </section>

      <section aria-labelledby="gallery-overlays-heading" className={shared.group}>
        <div className={shared.groupHeader}>
          <p className={shared.eyebrow}>Overlays</p>
          <h2 id="gallery-overlays-heading" className={shared.title}>
            Modal & dropdown
          </h2>
          <p className={shared.description}>
            Dialogs trap focus, close on Escape or backdrop click, lock body scroll and restore
            focus. Menus support Arrow keys, Home/End, Escape and outside click.
          </p>
        </div>
        <Card padding="md">
          <CardHeader
            eyebrow="Overlay primitives"
            title="Try them with mouse or keyboard"
            description="Neither control holds business logic; both manage focus and dismissal accessibly."
          />
          <div className={shared.row}>
            <Button onClick={() => setModalOpen(true)} leftIcon={<Icon name="duel" size={16} />}>
              Open modal
            </Button>
            <Dropdown label="Match actions" items={matchMenuItems} align="start" />
            <Button
              variant="ghost"
              onClick={() =>
                notify('Menus stay anchored', 'info', 'Dropdowns align to start or end.')
              }
            >
              Toast check
            </Button>
          </div>
          <p className={cx(shared.note, styles.overlayNote)}>
            Keyboard path: Tab to a control, press Enter or Space, use Arrow keys to move through
            menu items or Tab inside the dialog, then Escape to dismiss.
          </p>
        </Card>

        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title="Confirm your answer"
          description="A calm checkpoint before an irreversible action."
          footer={
            <>
              <Button variant="ghost" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  setModalOpen(false)
                  notify(
                    'Modal confirmed',
                    'success',
                    'Focus returns to the button that opened the dialog.',
                  )
                }}
              >
                Confirm preview
              </Button>
            </>
          }
        >
          <div className={shared.overlayBody}>
            <p>
              This dialog demonstrates the shared Modal primitive: portal rendering, focus trapping,
              Escape and backdrop dismissal, scroll locking and focus restoration.
            </p>
            <Input
              label="Note (optional preview)"
              name="modalNote"
              placeholder="Type freely — nothing is saved"
              hint="Inputs inside dialogs inherit the same field contract."
            />
          </div>
        </Modal>
      </section>
    </div>
  )
}
