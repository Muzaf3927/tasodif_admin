import { Button, Card, Flex, Form, Input, Modal, Select, Space, Switch, Table, Tabs, Tag, Typography } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '../api/client'
import type { Admin, LogRow, Paginated } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { useNotify } from '../hooks'
import { ROLE, fmtDate, options } from '../labels'

const ACTIONS: Record<string, string> = {
  'auth.login': 'Вход', 'request.approve': 'Одобрил заявку', 'request.reject': 'Отклонил заявку',
  'report.dismiss': 'Отклонил жалобу', 'report.hide': 'Жалоба: скрыл', 'report.delete': 'Жалоба: удалил', 'report.ban': 'Жалоба: бан',
  'publication.edit': 'Изменил публикацию', 'publication.photo_add': 'Добавил фото', 'publication.hide': 'Скрыл публикацию',
  'publication.unhide': 'Показал публикацию', 'publication.publish': 'Опубликовал', 'publication.delete': 'Удалил публикацию',
  'publication.restore': 'Восстановил публикацию', 'comment.delete': 'Удалил комментарий', 'message.delete': 'Удалил сообщение',
  'chat.view': 'Открыл переписку', 'user.ban': 'Забанил', 'user.unban': 'Разбанил', 'dictionary.create': 'Справочник: добавил',
  'dictionary.update': 'Справочник: изменил', 'dictionary.delete': 'Справочник: удалил', 'settings.update': 'Изменил настройки',
  'admin.create': 'Создал админа', 'admin.update': 'Изменил админа',
}

function AdminsTab() {
  const { admin: me } = useAuth()
  const [creating, setCreating] = useState(false)
  const [passwordFor, setPasswordFor] = useState<Admin | null>(null)
  const [form] = Form.useForm()
  const [pwForm] = Form.useForm()
  const qc = useQueryClient()
  const notify = useNotify()

  const query = useQuery({ queryKey: ['admins'], queryFn: () => api.get<{ data: Admin[] }>('/admins').then((r) => r.data) })
  const refresh = () => qc.invalidateQueries({ queryKey: ['admins'] })
  const create = useMutation({
    mutationFn: (v: unknown) => api.post('/admins', v),
    onSuccess: () => { notify.ok('Учётная запись создана'); setCreating(false); form.resetFields(); refresh() },
    onError: notify.error,
  })
  const update = useMutation({
    mutationFn: ({ id, ...v }: { id: number } & Record<string, unknown>) => api.patch(`/admins/${id}`, v),
    onSuccess: () => { notify.ok('Сохранено'); setPasswordFor(null); refresh() },
    onError: notify.error,
  })

  return (
    <Flex vertical gap={12}>
      <div><Button type="primary" icon={<PlusOutlined />} onClick={() => setCreating(true)}>Добавить</Button></div>
      <Table<Admin>
        rowKey="id"
        loading={query.isLoading}
        dataSource={query.data}
        pagination={false}
        scroll={{ x: 700 }}
        columns={[
          { title: 'Логин', render: (_, a) => <Space>{a.login}{a.id === me?.id && <Tag>это вы</Tag>}</Space> },
          {
            title: 'Роль', width: 200,
            render: (_, a) => (
              <Select value={a.role} disabled={a.id === me?.id} options={options(ROLE)} style={{ width: 170 }}
                onChange={(role) => update.mutate({ id: a.id, role })} />
            ),
          },
          {
            title: 'Активен', width: 100,
            render: (_, a) => <Switch checked={a.is_active} disabled={a.id === me?.id} onChange={(is_active) => update.mutate({ id: a.id, is_active })} />,
          },
          { title: 'Последний вход', width: 160, render: (_, a) => fmtDate(a.last_login_at) },
          { title: '', width: 150, render: (_, a) => <Button size="small" onClick={() => { pwForm.resetFields(); setPasswordFor(a) }}>Сменить пароль</Button> },
        ]}
      />
      <Modal open={creating} title="Новый админ / модератор" okText="Создать" confirmLoading={create.isPending}
        onCancel={() => setCreating(false)} onOk={() => form.submit()} destroyOnHidden>
        <Form form={form} layout="vertical" initialValues={{ role: 'moderator' }} onFinish={(v) => create.mutate(v)}>
          <Form.Item name="login" label="Логин" rules={[{ required: true }, { pattern: /^[A-Za-z0-9_.]{3,50}$/, message: 'Латиница, цифры, _ и .' }]}><Input /></Form.Item>
          <Form.Item name="password" label="Пароль" rules={[{ required: true }, { min: 8, message: 'Минимум 8 символов' }]}><Input.Password /></Form.Item>
          <Form.Item name="role" label="Роль"><Select options={options(ROLE)} /></Form.Item>
        </Form>
      </Modal>
      <Modal open={!!passwordFor} title={`Новый пароль: ${passwordFor?.login}`} okText="Сохранить" confirmLoading={update.isPending}
        onCancel={() => setPasswordFor(null)} onOk={() => pwForm.submit()} destroyOnHidden>
        <Form form={pwForm} layout="vertical" onFinish={(v) => passwordFor && update.mutate({ id: passwordFor.id, password: v.password })}>
          <Form.Item name="password" label="Пароль" extra="Все сессии этого админа будут закрыты" rules={[{ required: true }, { min: 8, message: 'Минимум 8 символов' }]}>
            <Input.Password />
          </Form.Item>
        </Form>
      </Modal>
    </Flex>
  )
}

function LogsTab() {
  const [adminId, setAdminId] = useState<number>()
  const [action, setAction] = useState<string>()
  const [page, setPage] = useState(1)
  const admins = useQuery({ queryKey: ['admins'], queryFn: () => api.get<{ data: Admin[] }>('/admins').then((r) => r.data) })
  const query = useQuery({
    queryKey: ['logs', adminId, action, page],
    queryFn: () => api.get<Paginated<LogRow>>('/logs', { admin_id: adminId, action, page, per_page: 50 }),
  })

  return (
    <Flex vertical gap={12}>
      <Space wrap>
        <Select allowClear placeholder="Кто" value={adminId} onChange={(v) => { setAdminId(v); setPage(1) }}
          options={admins.data?.map((a) => ({ value: a.id, label: a.login }))} style={{ width: 180 }} />
        <Select allowClear placeholder="Действие" value={action} onChange={(v) => { setAction(v); setPage(1) }}
          options={[
            { value: 'request.', label: 'Заявки' }, { value: 'report.', label: 'Жалобы' }, { value: 'publication.', label: 'Публикации' },
            { value: 'user.', label: 'Баны' }, { value: 'chat.', label: 'Просмотр переписок' }, { value: 'settings.', label: 'Настройки' },
            { value: 'admin.', label: 'Админы' }, { value: 'auth.', label: 'Входы' },
          ]} style={{ width: 200 }} />
      </Space>
      <Table<LogRow>
        rowKey="id"
        size="small"
        loading={query.isLoading}
        dataSource={query.data?.data}
        scroll={{ x: 800 }}
        pagination={{ current: page, total: query.data?.meta.total, pageSize: 50, onChange: setPage, showSizeChanger: false }}
        columns={[
          { title: 'Когда', width: 150, render: (_, l) => fmtDate(l.created_at) },
          { title: 'Кто', width: 130, render: (_, l) => l.admin?.login ?? '—' },
          { title: 'Что', width: 220, render: (_, l) => ACTIONS[l.action] ?? l.action },
          { title: 'Объект', width: 160, render: (_, l) => (l.target_type ? `${l.target_type} #${l.target_id}` : '—') },
          {
            title: 'Детали',
            render: (_, l) => l.payload && (
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {Object.entries(l.payload).map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`).join(' · ')}
              </Typography.Text>
            ),
          },
        ]}
      />
    </Flex>
  )
}

export function AdminsPage() {
  return (
    <Flex vertical gap={16}>
      <Typography.Title level={3} style={{ margin: 0 }}>Админы и журнал</Typography.Title>
      <Card size="small">
        <Tabs items={[
          { key: 'admins', label: 'Учётные записи', children: <AdminsTab /> },
          { key: 'logs', label: 'Журнал действий', children: <LogsTab /> },
        ]} />
      </Card>
    </Flex>
  )
}
