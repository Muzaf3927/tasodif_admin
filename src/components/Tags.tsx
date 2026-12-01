import { Tag } from 'antd'
import { REQUEST_STATUS, SECTION, STATUS } from '../labels'

export function StatusTag({ status, deleted }: { status: string; deleted?: string | null }) {
  const s = deleted ? STATUS.deleted : (STATUS[status] ?? { text: status, color: 'default' })
  return <Tag color={s.color}>{s.text}</Tag>
}

export function RequestStatusTag({ status }: { status: string }) {
  const s = REQUEST_STATUS[status] ?? { text: status, color: 'default' }
  return <Tag color={s.color}>{s.text}</Tag>
}

export function SectionTag({ section }: { section: string }) {
  const colors: Record<string, string> = { dating: 'magenta', family: 'purple', who: 'blue', search: 'cyan' }
  return <Tag color={colors[section]}>{SECTION[section] ?? section}</Tag>
}
