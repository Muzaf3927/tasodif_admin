import { Button, Card, Flex, InputNumber, Popconfirm, Space, Switch, Table, Tag, Typography } from 'antd'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { api } from '../api/client'
import type { CommentRow, Paginated } from '../api/types'
import { UserBriefView } from '../components/UserBriefView'
import { useNotify } from '../hooks'
import { fmtDate } from '../labels'

export function CommentsPage() {
  const [postId, setPostId] = useState<number | null>(null)
  const [userId, setUserId] = useState<number | null>(null)
  const [withDeleted, setWithDeleted] = useState(false)
  const [page, setPage] = useState(1)
  const qc = useQueryClient()
  const notify = useNotify()

  const query = useQuery({
    queryKey: ['comments', postId, userId, withDeleted, page],
    queryFn: () => api.get<Paginated<CommentRow>>('/comments', { post_id: postId, user_id: userId, with_deleted: withDeleted ? 1 : undefined, page, per_page: 30 }),
  })
  const remove = useMutation({
    mutationFn: (id: number) => api.delete(`/comments/${id}`),
    onSuccess: () => { notify.ok('Комментарий удалён'); qc.invalidateQueries({ queryKey: ['comments'] }) },
    onError: notify.error,
  })

  return (
    <Flex vertical gap={16}>
      <Typography.Title level={3} style={{ margin: 0 }}>Комментарии</Typography.Title>
      <Card size="small">
        <Space wrap>
          <InputNumber placeholder="ID поста" value={postId} min={1} onChange={(v) => { setPostId(v); setPage(1) }} style={{ width: 130 }} />
          <InputNumber placeholder="ID автора" value={userId} min={1} onChange={(v) => { setUserId(v); setPage(1) }} style={{ width: 130 }} />
          <Space><Switch checked={withDeleted} onChange={setWithDeleted} />Показывать удалённые</Space>
        </Space>
      </Card>
      <Table<CommentRow>
        rowKey="id"
        loading={query.isLoading}
        dataSource={query.data?.data}
        scroll={{ x: 800 }}
        pagination={{ current: page, total: query.data?.meta.total, pageSize: 30, onChange: setPage, showSizeChanger: false }}
        columns={[
          { title: 'ID', dataIndex: 'id', width: 70 },
          { title: 'Пост', width: 90, render: (_, c) => <Link to={`/publications?kind=post&id=${c.post_id}`}>#{c.post_id}</Link> },
          { title: 'Автор', width: 230, render: (_, c) => <UserBriefView user={c.author} compact /> },
          {
            title: 'Текст',
            render: (_, c) => (
              <span className="pre-wrap">
                {c.parent_id && <Tag>ответ на #{c.parent_id}</Tag>}
                {c.body}
              </span>
            ),
          },
          { title: 'Дата', width: 150, render: (_, c) => fmtDate(c.created_at) },
          {
            title: '',
            width: 110,
            render: (_, c) =>
              c.deleted_at ? <Tag color="volcano">Удалён</Tag> : (
                <Popconfirm title="Удалить комментарий?" okButtonProps={{ danger: true }} onConfirm={() => remove.mutate(c.id)}>
                  <Button danger size="small">Удалить</Button>
                </Popconfirm>
              ),
          },
        ]}
      />
    </Flex>
  )
}
