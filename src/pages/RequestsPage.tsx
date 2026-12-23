import { Alert, Button, Card, Empty, Flex, InputNumber, Pagination, Popconfirm, Segmented, Select, Space, Spin, Tag, Tooltip, Typography } from 'antd'
import { CheckOutlined, CloseOutlined, UndoOutlined } from '@ant-design/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '../api/client'
import type { ModerationRequest, Paginated } from '../api/types'
import { PublicationView } from '../components/PublicationView'
import { ReasonModal } from '../components/Prompts'
import { RequestStatusTag } from '../components/Tags'
import { useNotify } from '../hooks'
import { REQUEST_STATUS, REQUEST_TYPE, SECTION, fmtDate, options } from '../labels'

const STATUSES = ['pending', 'approved', 'rejected', 'cancelled'] as const

export function RequestsPage() {
  const [status, setStatus] = useState<string>('pending')
  const [type, setType] = useState<string>()
  const [section, setSection] = useState<string>()
  const [id, setId] = useState<number | null>(null)
  const [page, setPage] = useState(1)
  const [rejecting, setRejecting] = useState<ModerationRequest | null>(null)
  const qc = useQueryClient()
  const notify = useNotify()

  const query = useQuery({
    queryKey: ['requests', status, type, section, id, page],
    queryFn: () => api.get<Paginated<ModerationRequest>>('/moderation-requests', { status, type, section, id, page, per_page: 10 }),
  })

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['requests'] })
    qc.invalidateQueries({ queryKey: ['counters'] })
  }
  const approve = useMutation({
    mutationFn: (r: ModerationRequest) => api.post(`/moderation-requests/${r.id}/approve`),
    onSuccess: () => { notify.ok('Одобрено — пользователь получит уведомление'); refresh() },
    onError: notify.error,
  })
  const reapprove = useMutation({
    mutationFn: (r: ModerationRequest) => api.post(`/moderation-requests/${r.id}/reapprove`),
    onSuccess: () => { notify.ok('Опубликовано — пользователь получит уведомление «одобрено»'); refresh() },
    onError: notify.error,
  })
  const reject = useMutation({
    mutationFn: ({ r, comment }: { r: ModerationRequest; comment: string }) => api.post(`/moderation-requests/${r.id}/reject`, { comment }),
    onSuccess: () => { notify.ok('Отклонено'); setRejecting(null); refresh() },
    onError: notify.error,
  })

  const reset = (fn: () => void) => { fn(); setPage(1) }

  return (
    <Flex vertical gap={16}>
      <Flex justify="space-between" align="center" wrap gap={12}>
        <Typography.Title level={3} style={{ margin: 0 }}>Заявки</Typography.Title>
        <Segmented
          value={status}
          onChange={(v) => reset(() => setStatus(String(v)))}
          options={STATUSES.map((s) => ({ value: s, label: REQUEST_STATUS[s].text }))}
        />
      </Flex>

      <Card size="small">
        <Space wrap>
          <InputNumber
            placeholder="ID из Telegram"
            value={id}
            onChange={(v) => reset(() => setId(v))}
            min={1}
            style={{ width: 160 }}
          />
          <Select allowClear placeholder="Раздел" value={section} onChange={(v) => reset(() => setSection(v))} options={options(SECTION)} style={{ width: 160 }} />
          <Select allowClear placeholder="Тип заявки" value={type} onChange={(v) => reset(() => setType(v))} options={options(REQUEST_TYPE)} style={{ width: 180 }} />
          {query.data && <Typography.Text type="secondary">Найдено: {query.data.meta.total}</Typography.Text>}
        </Space>
      </Card>

      {query.isError && <Alert type="error" title="Не удалось загрузить заявки" />}
      {query.isLoading && <Spin />}
      {query.data && query.data.data.length === 0 && (
        <Empty description={status === 'pending' ? 'Очередь пуста — всё проверено' : 'Ничего не найдено'} />
      )}

      {query.data?.data.map((r) => (
        <Card
          key={r.id}
          size="small"
          title={
            <Space wrap>
              <Tag color={r.type === 'publish' ? 'magenta' : r.type === 'delete' ? 'red' : 'blue'}>{REQUEST_TYPE[r.type]}</Tag>
              <Typography.Text type="secondary">Заявка #{r.id} · {fmtDate(r.created_at)}</Typography.Text>
              <RequestStatusTag status={r.status} />
            </Space>
          }
          extra={
            r.status === 'pending' ? (
              <Space>
                <Button type="primary" icon={<CheckOutlined />} loading={approve.isPending && approve.variables?.id === r.id} onClick={() => approve.mutate(r)}>
                  Одобрить
                </Button>
                <Button danger icon={<CloseOutlined />} onClick={() => setRejecting(r)}>Отклонить</Button>
              </Space>
            ) : r.status === 'rejected' && r.type === 'publish' && (
              r.can_reapprove ? (
                <Popconfirm
                  title="Всё-таки одобрить?"
                  description="Публикация появится в ленте, пользователь получит уведомление «одобрено»."
                  okText="Одобрить"
                  cancelText="Отмена"
                  onConfirm={() => reapprove.mutate(r)}
                >
                  <Button icon={<UndoOutlined />} loading={reapprove.isPending && reapprove.variables?.id === r.id}>Всё-таки одобрить</Button>
                </Popconfirm>
              ) : (
                <Tooltip title="Нельзя: пользователь уже исправил или удалил публикацию, либо по ней есть новая заявка">
                  <Button icon={<UndoOutlined />} disabled>Всё-таки одобрить</Button>
                </Tooltip>
              )
            )
          }
        >
          <Flex vertical gap={12}>
            {r.reason && <Alert type="info" title="Причина от пользователя" description={<span className="pre-wrap">{r.reason}</span>} />}
            {r.status !== 'pending' && (
              <Typography.Text type="secondary">
                Решение: {r.admin?.login ?? '—'}, {fmtDate(r.resolved_at)}
                {r.admin_comment && ` — «${r.admin_comment}»`}
              </Typography.Text>
            )}
            {r.target ? <PublicationView publication={r.target} /> : <Alert type="warning" title="Публикация не найдена" />}
          </Flex>
        </Card>
      ))}

      {query.data && query.data.meta.total > 10 && (
        <Pagination current={page} total={query.data.meta.total} pageSize={10} onChange={setPage} showSizeChanger={false} />
      )}

      <ReasonModal
        open={!!rejecting}
        title={rejecting?.type === 'publish' ? 'Отклонить публикацию' : 'Отклонить заявку'}
        label={rejecting?.type === 'publish' ? 'Причина (пользователь увидит её и сможет исправить)' : 'Комментарий для пользователя'}
        required
        danger
        okText="Отклонить"
        loading={reject.isPending}
        onCancel={() => setRejecting(null)}
        onSubmit={(comment) => rejecting && reject.mutate({ r: rejecting, comment })}
      />
    </Flex>
  )
}
