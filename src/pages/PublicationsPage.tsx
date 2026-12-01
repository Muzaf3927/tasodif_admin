import { Card, Flex, Input, InputNumber, Segmented, Select, Space, Table, Tag, Typography } from 'antd'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { api } from '../api/client'
import type { Paginated, Publication } from '../api/types'
import { PublicationDrawer } from '../components/PublicationDrawer'
import { SectionTag, StatusTag } from '../components/Tags'
import { UserBriefView } from '../components/UserBriefView'
import { STATUS, fmtDate } from '../labels'

type Kind = 'dating' | 'family' | 'post'

const preview = (p: Publication) => String(p.fields.description ?? p.fields.about ?? '')

export function PublicationsPage() {
  const [params, setParams] = useSearchParams()
  const kind = (params.get('kind') as Kind) ?? 'dating'
  const [status, setStatus] = useState<string>()
  const [section, setSection] = useState<string>()
  const [q, setQ] = useState('')
  const [userId, setUserId] = useState<number | null>(params.get('user_id') ? Number(params.get('user_id')) : null)
  const [page, setPage] = useState(1)
  const [opened, setOpened] = useState<number | null>(params.get('id') ? Number(params.get('id')) : null)

  const query = useQuery({
    queryKey: ['publications', kind, status, section, q, userId, page],
    queryFn: () => api.get<Paginated<Publication>>(`/publications/${kind}`, {
      status, section: kind === 'post' ? section : undefined, q, user_id: userId, page, per_page: 20,
    }),
  })

  const setKind = (k: Kind) => {
    setParams({ kind: k })
    setPage(1)
    setSection(undefined)
  }

  return (
    <Flex vertical gap={16}>
      <Flex justify="space-between" align="center" wrap gap={12}>
        <Typography.Title level={3} style={{ margin: 0 }}>Публикации</Typography.Title>
        <Segmented
          value={kind}
          onChange={(v) => setKind(v as Kind)}
          options={[{ value: 'dating', label: 'Знакомства' }, { value: 'family', label: 'Семья' }, { value: 'post', label: 'Посты' }]}
        />
      </Flex>

      <Card size="small">
        <Space wrap>
          <Select
            allowClear
            placeholder="Статус"
            value={status}
            onChange={(v) => { setStatus(v); setPage(1) }}
            options={Object.entries(STATUS).map(([value, s]) => ({ value, label: s.text }))}
            style={{ width: 170 }}
          />
          {kind === 'post' && (
            <Select
              allowClear
              placeholder="Раздел"
              value={section}
              onChange={(v) => { setSection(v); setPage(1) }}
              options={[{ value: 'who', label: 'Кто он?' }, { value: 'search', label: 'Ищу тебя' }]}
              style={{ width: 150 }}
            />
          )}
          <Input.Search allowClear placeholder="Поиск по тексту" onSearch={(v) => { setQ(v); setPage(1) }} style={{ width: 240 }} />
          <InputNumber placeholder="ID автора" value={userId} min={1} onChange={(v) => { setUserId(v); setPage(1) }} style={{ width: 130 }} />
        </Space>
      </Card>

      <Table<Publication>
        rowKey="id"
        size="middle"
        loading={query.isLoading}
        dataSource={query.data?.data}
        scroll={{ x: 900 }}
        onRow={(p) => ({ onClick: () => setOpened(p.id), style: { cursor: 'pointer' } })}
        pagination={{ current: page, total: query.data?.meta.total, pageSize: 20, onChange: setPage, showSizeChanger: false }}
        columns={[
          { title: 'ID', dataIndex: 'id', width: 70 },
          { title: 'Раздел', width: 120, render: (_, p) => <SectionTag section={p.section} /> },
          { title: 'Автор', width: 240, render: (_, p) => <UserBriefView user={p.author} compact /> },
          {
            title: 'Текст',
            render: (_, p) => (
              <Typography.Text ellipsis style={{ maxWidth: 360 }}>
                {p.fields.is_anonymous ? <Tag color="purple">Аноним</Tag> : null}
                {preview(p)}
              </Typography.Text>
            ),
          },
          { title: 'Фото', width: 70, render: (_, p) => p.photos.length },
          { title: 'Статус', width: 140, render: (_, p) => <StatusTag status={p.status} deleted={p.deleted_at} /> },
          { title: 'Жалобы', width: 90, render: (_, p) => (p.pending_reports ? <Tag color="red">{p.pending_reports}</Tag> : '—') },
          { title: 'Создано', width: 150, render: (_, p) => fmtDate(p.created_at) },
        ]}
      />

      <PublicationDrawer kind={kind} id={opened} onClose={() => setOpened(null)} />
    </Flex>
  )
}
