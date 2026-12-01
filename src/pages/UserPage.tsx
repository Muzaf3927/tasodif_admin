import { Alert, Button, Card, Col, Empty, Flex, Popconfirm, Row, Space, Spin, Statistic, Table, Tag, Typography } from 'antd'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { api } from '../api/client'
import type { ShortReport, UserCard } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { BanModal } from '../components/Prompts'
import { PublicationView } from '../components/PublicationView'
import { RequestStatusTag } from '../components/Tags'
import { UserBriefView } from '../components/UserBriefView'
import { useNotify } from '../hooks'
import { PUB_TYPE, PUB_URL, REPORT_REASON, fmtDate } from '../labels'

const targetLink = (r: ShortReport) =>
  r.target_type === 'chat' ? `/chats/${r.target_id}` :
  r.target_type === 'comment' ? `/comments` :
  `/publications?kind=${PUB_URL[r.target_type]}&id=${r.target_id}`

function ReportsTable({ rows }: { rows: ShortReport[] }) {
  if (!rows.length) return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Нет" />
  return (
    <Table<ShortReport>
      rowKey="id"
      size="small"
      pagination={false}
      dataSource={rows}
      columns={[
        { title: 'Причина', render: (_, r) => REPORT_REASON[r.reason] },
        { title: 'Объект', render: (_, r) => <Link to={targetLink(r)}>{PUB_TYPE[r.target_type]} #{r.target_id}</Link> },
        { title: 'Статус', render: (_, r) => <RequestStatusTag status={r.status} /> },
        { title: 'Дата', render: (_, r) => fmtDate(r.created_at) },
      ]}
    />
  )
}

export function UserPage() {
  const { id } = useParams()
  const { isAdmin } = useAuth()
  const [banOpen, setBanOpen] = useState(false)
  const qc = useQueryClient()
  const notify = useNotify()

  const query = useQuery({
    queryKey: ['user', id],
    queryFn: () => api.get<{ data: UserCard }>(`/users/${id}`).then((r) => r.data),
  })
  const refresh = () => { qc.invalidateQueries({ queryKey: ['user', id] }); qc.invalidateQueries({ queryKey: ['users'] }) }
  const ban = useMutation({
    mutationFn: (v: { reason: string; days: number | null }) => api.post(`/users/${id}/ban`, { reason: v.reason, days: v.days ?? undefined }),
    onSuccess: () => { notify.ok('Пользователь забанен, все его сессии закрыты'); setBanOpen(false); refresh() },
    onError: notify.error,
  })
  const unban = useMutation({
    mutationFn: () => api.post(`/users/${id}/unban`),
    onSuccess: () => { notify.ok('Бан снят'); refresh() },
    onError: notify.error,
  })

  if (query.isLoading) return <Spin />
  if (!query.data) return <Alert type="error" title="Пользователь не найден" />
  const { user, stats, publications, reports_against, reports_by } = query.data

  return (
    <Flex vertical gap={16}>
      <Card>
        <Flex justify="space-between" align="center" wrap gap={16}>
          <UserBriefView user={user} />
          {isAdmin && !user.deleted_at && (
            user.is_banned ? (
              <Popconfirm title="Снять бан?" onConfirm={() => unban.mutate()}>
                <Button loading={unban.isPending}>Разбанить</Button>
              </Popconfirm>
            ) : (
              <Button danger onClick={() => setBanOpen(true)}>Забанить</Button>
            )
          )}
        </Flex>
        <Row gutter={16} style={{ marginTop: 16 }}>
          <Col xs={12} md={6}><Statistic title="Публикаций" value={publications.length} /></Col>
          <Col xs={12} md={6}><Statistic title="Чатов" value={stats.chats} /></Col>
          <Col xs={12} md={6}><Statistic title="Комментариев" value={stats.comments} /></Col>
          <Col xs={12} md={6}><Statistic title="Запросов за сутки" value={stats.chat_requests_24h} suffix="/ 30" /></Col>
        </Row>
        <Space wrap style={{ marginTop: 12 }}>
          <Typography.Text type="secondary">Регистрация {fmtDate(user.created_at)}</Typography.Text>
          <Typography.Text type="secondary">· Дата рождения {new Date(user.birth_date).toLocaleDateString('ru-RU')}</Typography.Text>
          <Tag>{user.locale === 'uz' ? 'Oʻzbekcha' : 'Русский'}</Tag>
        </Space>
      </Card>

      <Row gutter={16}>
        <Col xs={24} lg={12}><Card size="small" title={`Жалобы на пользователя (${reports_against.length})`}><ReportsTable rows={reports_against} /></Card></Col>
        <Col xs={24} lg={12}><Card size="small" title={`Жалобы от пользователя (${reports_by.length})`}><ReportsTable rows={reports_by} /></Card></Col>
      </Row>

      <Typography.Title level={4} style={{ margin: 0 }}>Публикации</Typography.Title>
      {publications.length === 0 && <Empty description="Публикаций нет" />}
      {publications.map((p) => (
        <PublicationView
          key={`${p.type}-${p.id}`}
          publication={p}
          extra={<Link to={`/publications?kind=${PUB_URL[p.type]}&id=${p.id}`}>Открыть</Link>}
        />
      ))}

      <BanModal open={banOpen} nickname={user.nickname} loading={ban.isPending} onCancel={() => setBanOpen(false)} onSubmit={(v) => ban.mutate(v)} />
    </Flex>
  )
}
