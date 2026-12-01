import { Card, Flex, Input, Segmented, Select, Space, Table, Typography } from 'antd'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { api } from '../api/client'
import type { Paginated, UserBrief } from '../api/types'
import { UserBriefView } from '../components/UserBriefView'
import { fmtDate } from '../labels'

export function UsersPage() {
  const [q, setQ] = useState('')
  const [state, setState] = useState('all')
  const [gender, setGender] = useState<string>()
  const [page, setPage] = useState(1)
  const navigate = useNavigate()

  const query = useQuery({
    queryKey: ['users', q, state, gender, page],
    queryFn: () => api.get<Paginated<UserBrief>>('/users', { q, state: state === 'all' ? undefined : state, gender, page, per_page: 25 }),
  })

  return (
    <Flex vertical gap={16}>
      <Flex justify="space-between" align="center" wrap gap={12}>
        <Typography.Title level={3} style={{ margin: 0 }}>Пользователи</Typography.Title>
        <Segmented
          value={state}
          onChange={(v) => { setState(String(v)); setPage(1) }}
          options={[{ value: 'all', label: 'Все' }, { value: 'active', label: 'Активные' }, { value: 'banned', label: 'Забаненные' }, { value: 'deleted', label: 'Удалённые' }]}
        />
      </Flex>
      <Card size="small">
        <Space wrap>
          <Input.Search allowClear placeholder="Ник, телефон или ID" onSearch={(v) => { setQ(v); setPage(1) }} style={{ width: 280 }} />
          <Select allowClear placeholder="Пол" value={gender} onChange={(v) => { setGender(v); setPage(1) }}
            options={[{ value: 'male', label: 'Мужской' }, { value: 'female', label: 'Женский' }]} style={{ width: 140 }} />
          {query.data && <Typography.Text type="secondary">Найдено: {query.data.meta.total}</Typography.Text>}
        </Space>
      </Card>
      <Table<UserBrief>
        rowKey="id"
        loading={query.isLoading}
        dataSource={query.data?.data}
        scroll={{ x: 760 }}
        onRow={(u) => ({ onClick: () => navigate(`/users/${u.id}`), style: { cursor: 'pointer' } })}
        pagination={{ current: page, total: query.data?.meta.total, pageSize: 25, onChange: setPage, showSizeChanger: false }}
        columns={[
          { title: 'Пользователь', render: (_, u) => <UserBriefView user={u} /> },
          { title: 'Регистрация', width: 150, render: (_, u) => fmtDate(u.created_at) },
          { title: 'Был(а) в сети', width: 150, render: (_, u) => fmtDate(u.last_seen_at) },
        ]}
      />
    </Flex>
  )
}
