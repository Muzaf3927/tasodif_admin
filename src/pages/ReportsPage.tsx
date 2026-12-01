import { Alert, Button, Card, Dropdown, Empty, Flex, Pagination, Segmented, Select, Space, Spin, Tag, Typography } from 'antd'
import { DownOutlined, MessageOutlined } from '@ant-design/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { api } from '../api/client'
import type { Paginated, Publication, Report } from '../api/types'
import { BanModal, ReasonModal } from '../components/Prompts'
import { PublicationView } from '../components/PublicationView'
import { RequestStatusTag } from '../components/Tags'
import { UserBriefView } from '../components/UserBriefView'
import { useNotify } from '../hooks'
import { PUB_TYPE, REPORT_REASON, fmtDate, options } from '../labels'

type Action = 'dismiss' | 'hide' | 'delete' | 'ban'

function ReportTarget({ report }: { report: Report }) {
  const t = report.target
  if (!t) return <Alert type="warning" title="Объект жалобы не найден" />
  if (report.target_type === 'comment' && 'body' in t) {
    return (
      <Card size="small" title={`Комментарий к посту #${t.post_id}`}>
        {report.target_author && <UserBriefView user={report.target_author} compact />}
        <Typography.Paragraph className="pre-wrap" style={{ margin: '12px 0 0' }}>{t.body}</Typography.Paragraph>
        {t.deleted_at && <Tag color="volcano">Удалён</Tag>}
      </Card>
    )
  }
  if (report.target_type === 'chat') {
    return (
      <Card size="small" title="Переписка">
        <Flex vertical gap={8}>
          <Typography.Text>Нарушитель (собеседник того, кто пожаловался):</Typography.Text>
          {report.target_author && <UserBriefView user={report.target_author} />}
          <Link to={`/chats/${report.target_id}`}><Button icon={<MessageOutlined />}>Открыть переписку</Button></Link>
        </Flex>
      </Card>
    )
  }
  return <PublicationView publication={t as Publication} />
}

export function ReportsPage() {
  const [status, setStatus] = useState('pending')
  const [targetType, setTargetType] = useState<string>()
  const [reason, setReason] = useState<string>()
  const [page, setPage] = useState(1)
  const [pending, setPending] = useState<{ report: Report; action: Action } | null>(null)
  const qc = useQueryClient()
  const notify = useNotify()

  const query = useQuery({
    queryKey: ['reports', status, targetType, reason, page],
    queryFn: () => api.get<Paginated<Report>>('/reports', { status, target_type: targetType, reason, page, per_page: 10 }),
  })

  const resolve = useMutation({
    mutationFn: (v: { report: Report; action: Action; comment?: string; ban_reason?: string; ban_days?: number | null }) =>
      api.post(`/reports/${v.report.id}/resolve`, {
        action: v.action, comment: v.comment || undefined, ban_reason: v.ban_reason, ban_days: v.ban_days ?? undefined,
      }),
    onSuccess: () => {
      notify.ok('Решение принято — все жалобы на этот объект закрыты')
      setPending(null)
      qc.invalidateQueries({ queryKey: ['reports'] })
      qc.invalidateQueries({ queryKey: ['counters'] })
    },
    onError: notify.error,
  })

  const actionsFor = (r: Report) => [
    { key: 'dismiss', label: 'Отклонить жалобу (нарушений нет)' },
    ...(r.target_type === 'chat' ? [] : [
      { key: 'hide', label: r.target_type === 'comment' ? 'Удалить комментарий' : 'Скрыть публикацию' },
      ...(r.target_type === 'comment' ? [] : [{ key: 'delete', label: 'Удалить публикацию', danger: true }]),
    ]),
    { key: 'ban', label: 'Забанить автора', danger: true },
  ]

  return (
    <Flex vertical gap={16}>
      <Flex justify="space-between" align="center" wrap gap={12}>
        <Typography.Title level={3} style={{ margin: 0 }}>Жалобы</Typography.Title>
        <Segmented
          value={status}
          onChange={(v) => { setStatus(String(v)); setPage(1) }}
          options={[{ value: 'pending', label: 'Новые' }, { value: 'resolved', label: 'Меры приняты' }, { value: 'rejected', label: 'Отклонённые' }]}
        />
      </Flex>
      <Card size="small">
        <Space wrap>
          <Select allowClear placeholder="На что" value={targetType} onChange={(v) => { setTargetType(v); setPage(1) }} options={options(PUB_TYPE)} style={{ width: 200 }} />
          <Select allowClear placeholder="Причина" value={reason} onChange={(v) => { setReason(v); setPage(1) }} options={options(REPORT_REASON)} style={{ width: 220 }} />
        </Space>
      </Card>

      {query.isLoading && <Spin />}
      {query.data?.data.length === 0 && <Empty description="Жалоб нет" />}

      {query.data?.data.map((r) => (
        <Card
          key={r.id}
          size="small"
          title={
            <Space wrap>
              <Tag color={r.reason === 'its_me' ? 'volcano' : 'red'}>{REPORT_REASON[r.reason]}</Tag>
              <Tag>{PUB_TYPE[r.target_type]}</Tag>
              <Typography.Text type="secondary">#{r.id} · {fmtDate(r.created_at)}</Typography.Text>
              {r.status !== 'pending' && <RequestStatusTag status={r.status} />}
            </Space>
          }
          extra={
            r.status === 'pending' && (
              <Dropdown
                menu={{
                  items: actionsFor(r),
                  onClick: ({ key }) => setPending({ report: r, action: key as Action }),
                }}
              >
                <Button type="primary">Решение <DownOutlined /></Button>
              </Dropdown>
            )
          }
        >
          <Flex vertical gap={12}>
            <Flex gap={8} align="center" wrap>
              <Typography.Text type="secondary">Пожаловался:</Typography.Text>
              <UserBriefView user={r.reporter} compact />
            </Flex>
            {r.text && <Alert type="info" title="Текст жалобы" description={<span className="pre-wrap">{r.text}</span>} />}
            {r.admin_comment && r.status !== 'pending' && <Typography.Text type="secondary">Решение: {r.admin_comment}</Typography.Text>}
            <ReportTarget report={r} />
          </Flex>
        </Card>
      ))}

      {query.data && query.data.meta.total > 10 && (
        <Pagination current={page} total={query.data.meta.total} pageSize={10} onChange={setPage} showSizeChanger={false} />
      )}

      <ReasonModal
        open={!!pending && pending.action !== 'ban'}
        title={pending ? actionsFor(pending.report).find((a) => a.key === pending.action)?.label ?? '' : ''}
        label="Комментарий (для журнала)"
        danger={pending?.action !== 'dismiss'}
        loading={resolve.isPending}
        onCancel={() => setPending(null)}
        onSubmit={(comment) => pending && resolve.mutate({ ...pending, comment })}
      />
      <BanModal
        open={pending?.action === 'ban'}
        nickname={pending?.report.target_author?.nickname}
        loading={resolve.isPending}
        onCancel={() => setPending(null)}
        onSubmit={({ reason: r, days }) => pending && resolve.mutate({ ...pending, ban_reason: r, ban_days: days })}
      />
    </Flex>
  )
}
