import { Alert, Button, Card, Flex, Popconfirm, Space, Spin, Tag, Typography, theme } from 'antd'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from 'react-router'
import { ApiError, api } from '../api/client'
import type { ChatDetails } from '../api/types'
import { UserBriefView } from '../components/UserBriefView'
import { useNotify } from '../hooks'
import { CHAT_STATUS, REPORT_REASON, SECTION, fmtDate } from '../labels'

/** Переписка — только по жалобе на чат. Каждый просмотр пишется в журнал. */
export function ChatPage() {
  const { id } = useParams()
  const { token } = theme.useToken()
  const qc = useQueryClient()
  const notify = useNotify()

  const query = useQuery({
    queryKey: ['chat', id],
    queryFn: () => api.get<{ data: ChatDetails }>(`/chats/${id}`).then((r) => r.data),
    retry: false,
  })
  const remove = useMutation({
    mutationFn: (messageId: number) => api.delete(`/messages/${messageId}`),
    onSuccess: () => { notify.ok('Сообщение удалено'); qc.invalidateQueries({ queryKey: ['chat', id] }) },
    onError: notify.error,
  })

  if (query.isLoading) return <Spin />
  if (query.error) return <Alert type="error" title={query.error instanceof ApiError ? query.error.message : 'Ошибка'} />
  const chat = query.data!

  return (
    <Flex vertical gap={16}>
      <Typography.Title level={3} style={{ margin: 0 }}>Переписка #{chat.id}</Typography.Title>
      <Alert type="warning" showIcon title="Переписка открыта по жалобе. Просмотр записан в журнал действий." />
      <Card size="small">
        <Flex gap={24} wrap>
          <div><Typography.Text type="secondary">Начал(а):</Typography.Text><UserBriefView user={chat.initiator} /></div>
          <div><Typography.Text type="secondary">Получатель:</Typography.Text><UserBriefView user={chat.recipient} /></div>
          <Space orientation="vertical" size={4}>
            <Tag>{CHAT_STATUS[chat.status] ?? chat.status}</Tag>
            <Typography.Text type="secondary">Через анкету: {SECTION[chat.source.section]} #{chat.source.profile_id}</Typography.Text>
          </Space>
        </Flex>
        <Space wrap style={{ marginTop: 12 }}>
          {chat.reports.map((r) => <Tag key={r.id} color="red">Жалоба: {REPORT_REASON[r.reason]}{r.text ? ` — ${r.text}` : ''}</Tag>)}
        </Space>
      </Card>
      <Card size="small" title={`Сообщения (${chat.messages.length})`}>
        <Flex vertical gap={8}>
          {chat.messages.map((m) => {
            const mine = m.sender_id === chat.initiator.id
            return (
              <Flex key={m.id} justify={mine ? 'flex-start' : 'flex-end'}>
                <div
                  style={{
                    maxWidth: '75%',
                    padding: '8px 12px',
                    borderRadius: 12,
                    background: mine ? token.colorFillSecondary : token.colorPrimaryBg,
                    opacity: m.deleted_at ? 0.5 : 1,
                  }}
                >
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    {mine ? chat.initiator.nickname : chat.recipient.nickname} · {fmtDate(m.created_at)}
                    {m.read_at && ' · прочитано'}
                  </Typography.Text>
                  <div className="pre-wrap" style={{ textDecoration: m.deleted_at ? 'line-through' : undefined }}>{m.body}</div>
                  {m.deleted_at ? (
                    <Tag color="volcano">Удалено</Tag>
                  ) : (
                    <Popconfirm title="Удалить сообщение у обоих?" okButtonProps={{ danger: true }} onConfirm={() => remove.mutate(m.id)}>
                      <Button type="link" danger size="small" style={{ padding: 0 }}>Удалить</Button>
                    </Popconfirm>
                  )}
                </div>
              </Flex>
            )
          })}
        </Flex>
      </Card>
    </Flex>
  )
}
