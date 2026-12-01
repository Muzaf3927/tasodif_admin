import { Alert, Card, Col, Flex, Row, Segmented, Spin, Statistic, Table, Typography } from 'antd'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { api } from '../api/client'
import type { PublicationStatus, Section, Stats } from '../api/types'
import { DayBars } from '../components/DayBars'
import { CHAT_STATUS, SECTION, STATUS } from '../labels'

const STATUSES: PublicationStatus[] = ['draft', 'rejected', 'published', 'hidden']

export function DashboardPage() {
  const [days, setDays] = useState(30)
  const navigate = useNavigate()
  const query = useQuery({
    queryKey: ['stats', days],
    queryFn: () => api.get<{ data: Stats }>('/stats', { days }).then((r) => r.data),
    refetchInterval: 60_000,
  })

  if (query.isLoading) return <Spin />
  if (!query.data) return <Alert type="error" title="Не удалось загрузить статистику" />
  const s = query.data

  const tiles = [
    { label: 'Пользователей', value: s.users.total, hint: `${s.users.male} м · ${s.users.female} ж` },
    { label: 'Активны за сутки', value: s.users.active_24h, hint: `за 7 дней: ${s.users.active_7d}` },
    { label: 'Ждут проверки', value: s.moderation.pending, hint: 'заявки в очереди', onClick: () => navigate('/requests') },
    { label: `Решения за ${days} дн.`, value: s.moderation.approved + s.moderation.rejected, hint: `одобрено ${s.moderation.approved} · отклонено ${s.moderation.rejected}` },
    { label: 'Сообщений всего', value: s.chats.messages_total, hint: Object.entries(s.chats.by_status).map(([k, v]) => `${CHAT_STATUS[k]?.toLowerCase()}: ${v}`).join(' · ') || 'чатов пока нет' },
    { label: 'Забанено', value: s.users.banned, hint: `удалили аккаунт: ${s.users.deleted}` },
  ]

  const pubRows = (Object.keys(SECTION) as Section[]).map((sec) => ({ section: sec, ...s.publications[sec] }))

  return (
    <Flex vertical gap={16}>
      <Flex justify="space-between" align="center" wrap gap={12}>
        <Typography.Title level={3} style={{ margin: 0 }}>Статистика</Typography.Title>
        <Segmented value={days} onChange={(v) => setDays(Number(v))} options={[{ value: 7, label: '7 дней' }, { value: 30, label: '30 дней' }, { value: 90, label: '90 дней' }]} />
      </Flex>

      <Row gutter={[16, 16]}>
        {tiles.map((t) => (
          <Col key={t.label} xs={12} md={8} xl={4}>
            <Card size="small" hoverable={!!t.onClick} onClick={t.onClick} style={{ height: '100%' }}>
              <Statistic title={t.label} value={t.value} groupSeparator=" " />
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>{t.hint}</Typography.Text>
            </Card>
          </Col>
        ))}
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={12}><Card size="small"><DayBars title="Регистрации по дням" unit="регистраций" data={s.registrations_by_day} /></Card></Col>
        <Col xs={24} xl={12}><Card size="small"><DayBars title="Сообщения по дням" unit="сообщений" data={s.chats.messages_by_day} /></Card></Col>
        <Col xs={24} xl={12}><Card size="small"><DayBars title="Новые чаты по дням" unit="чатов" data={s.chats.created_by_day} /></Card></Col>
        <Col xs={24} xl={12}>
          <Card size="small" title="Публикации по разделам">
            <Table
              size="small"
              rowKey="section"
              pagination={false}
              dataSource={pubRows}
              onRow={(r) => ({ onClick: () => navigate(`/publications?kind=${r.section === 'dating' ? 'dating' : r.section === 'family' ? 'family' : 'post'}`), style: { cursor: 'pointer' } })}
              columns={[
                { title: 'Раздел', render: (_, r) => SECTION[r.section] },
                ...STATUSES.map((st) => ({ title: STATUS[st].text, dataIndex: st, align: 'right' as const })),
              ]}
            />
          </Card>
        </Col>
      </Row>
    </Flex>
  )
}
