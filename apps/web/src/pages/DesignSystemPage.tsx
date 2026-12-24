import { PageContainer } from '@/components/ui/PageContainer'
import { Tabs, type TabItem } from '@/components/ui/Tabs'
import { ComponentsPanel } from '@/features/design-system/ComponentsPanel'
import { FeedbackPanel } from '@/features/design-system/FeedbackPanel'
import { FoundationsPanel } from '@/features/design-system/FoundationsPanel'

const tabs: TabItem[] = [
  {
    id: 'foundations',
    label: 'Foundations',
    icon: 'design',
    content: <FoundationsPanel />,
  },
  {
    id: 'components',
    label: 'Components',
    icon: 'overview',
    content: <ComponentsPanel />,
  },
  {
    id: 'feedback',
    label: 'Feedback',
    icon: 'info',
    content: <FeedbackPanel />,
  },
]

export default function DesignSystemPage() {
  return (
    <PageContainer
      eyebrow="Living reference · Phase 1"
      title="Design system"
      description="The Duel Ledger: tokens, accessible primitives, feedback patterns and gameplay components that every SkillDuels screen composes from."
    >
      <Tabs items={tabs} ariaLabel="Design system sections" defaultValue="foundations" />
    </PageContainer>
  )
}
