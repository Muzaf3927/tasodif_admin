import {
  Alert, Avatar, Button, DatePicker, Flex, Form, Input, Modal, Popconfirm, Segmented, Select, Space, Switch, Table, Tooltip, Typography, Upload,
} from 'antd'
import { CameraOutlined, DeleteOutlined, PlusOutlined, UserOutlined } from '@ant-design/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import dayjs, { type Dayjs } from 'dayjs'
import { useState } from 'react'
import { api } from '../api/client'
import { PublicationDrawer } from '../components/PublicationDrawer'
import { SectionTag, StatusTag } from '../components/Tags'
import { useNotify } from '../hooks'
import { SECTION } from '../labels'

type Kind = 'dating' | 'family' | 'post'
type Brief = { id: number; status: string } | null

interface FakeUser {
  id: number
  nickname: string
  gender: 'male' | 'female'
  age: number
  city: string | null
  avatar: string | null
  dating: Brief
  family: Brief
  posts: { id: number; section: 'who' | 'search'; status: string; description: string }[]
}

interface CreateValues {
  nickname: string
  gender: 'male' | 'female'
  birth_date: Dayjs
  city_id: number
  locale: 'ru' | 'uz'
}

function CreateUserModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [form] = Form.useForm<CreateValues>()
  const [avatar, setAvatar] = useState<File | null>(null)
  const qc = useQueryClient()
  const notify = useNotify()
  const cities = useQuery({
    queryKey: ['dict', 'cities'],
    enabled: open,
    queryFn: () => api.get<{ data: { id: number; name_ru: string }[] }>('/dictionaries/cities').then((r) => r.data.map((c) => ({ value: c.id, label: c.name_ru }))),
  })
  const create = useMutation({
    mutationFn: (v: CreateValues) => {
      const fd = new FormData()
      fd.append('nickname', v.nickname)
      fd.append('gender', v.gender)
      fd.append('birth_date', v.birth_date.format('YYYY-MM-DD'))
      fd.append('city_id', String(v.city_id))
      fd.append('locale', v.locale)
      if (avatar) fd.append('avatar', avatar)
      return api.post('/fake-users', fd)
    },
    onSuccess: () => {
      notify.ok('Пользователь создан')
      qc.invalidateQueries({ queryKey: ['fake-users'] })
      form.resetFields()
      setAvatar(null)
      onClose()
    },
    onError: notify.error,
  })

  return (
    <Modal open={open} title="Новый фейковый пользователь" okText="Создать" onOk={form.submit} confirmLoading={create.isPending} onCancel={onClose} destroyOnHidden>
      <Form form={form} layout="vertical" onFinish={create.mutate} initialValues={{ gender: 'female', locale: 'uz', birth_date: dayjs().subtract(24, 'year') }}>
        <Form.Item name="nickname" label="Ник" rules={[{ required: true, pattern: /^[A-Za-z0-9_.]{3,20}$/, message: '3–20 символов: латиница, цифры, _ и .' }]}>
          <Input placeholder="malika_95" maxLength={20} />
        </Form.Item>
        <Space wrap>
          <Form.Item name="gender" label="Пол">
            <Segmented options={[{ value: 'female', label: 'Женский' }, { value: 'male', label: 'Мужской' }]} />
          </Form.Item>
          <Form.Item name="birth_date" label="Дата рождения" rules={[{ required: true }]}>
            <DatePicker format="DD.MM.YYYY" maxDate={dayjs().subtract(18, 'year')} allowClear={false} />
          </Form.Item>
        </Space>
        <Space wrap>
          <Form.Item name="city_id" label="Город" rules={[{ required: true, message: 'Выберите город' }]}>
            <Select showSearch optionFilterProp="label" options={cities.data} loading={cities.isLoading} style={{ width: 240 }} placeholder="Город" />
          </Form.Item>
          <Form.Item name="locale" label="Язык">
            <Segmented options={[{ value: 'uz', label: 'Oʻzbekcha' }, { value: 'ru', label: 'Русский' }]} />
          </Form.Item>
        </Space>
        <Form.Item label="Аватар (по желанию)">
          <Upload accept="image/jpeg,image/png,image/webp" maxCount={1} beforeUpload={(f) => { setAvatar(f); return false }} onRemove={() => setAvatar(null)}>
            <Button icon={<CameraOutlined />}>Выбрать фото</Button>
          </Upload>
        </Form.Item>
      </Form>
    </Modal>
  )
}

function NewPostModal({ target, onClose, onCreated }: {
  target: { userId: number; section: 'who' | 'search' } | null
  onClose: () => void
  onCreated: (id: number) => void
}) {
  const [form] = Form.useForm<{ description: string; is_anonymous: boolean }>()
  const notify = useNotify()
  const create = useMutation({
    mutationFn: (v: { description: string; is_anonymous: boolean }) =>
      api.post<{ data: { id: number } }>(`/fake-users/${target!.userId}/publications/${target!.section}`, v),
    onSuccess: (r) => { form.resetFields(); onCreated(r.data.id) },
    onError: notify.error,
  })

  return (
    <Modal open={target !== null} title={target ? `Новый пост — ${SECTION[target.section]}` : ''} okText="Создать черновик"
      onOk={form.submit} confirmLoading={create.isPending} onCancel={onClose} destroyOnHidden>
      <Form form={form} layout="vertical" onFinish={create.mutate} initialValues={{ is_anonymous: false }}>
        <Form.Item name="description" label="Текст" rules={[{ required: true, message: 'Напишите текст' }]}>
          <Input.TextArea rows={5} maxLength={1000} showCount />
        </Form.Item>
        <Form.Item name="is_anonymous" label="Анонимно" valuePropName="checked"><Switch /></Form.Item>
      </Form>
    </Modal>
  )
}

/**
 * Фейковые пользователи: создать человека, затем черновик анкеты или поста от его имени.
 * Черновик открывается в обычной карточке публикации — там поля, фото и «Опубликовать».
 */
export function FakeUsersPage() {
  const qc = useQueryClient()
  const notify = useNotify()
  const [creating, setCreating] = useState(false)
  const [postTarget, setPostTarget] = useState<{ userId: number; section: 'who' | 'search' } | null>(null)
  const [opened, setOpened] = useState<{ kind: Kind; id: number } | null>(null)

  const query = useQuery({ queryKey: ['fake-users'], queryFn: () => api.get<{ data: FakeUser[] }>('/fake-users').then((r) => r.data) })
  const refresh = () => qc.invalidateQueries({ queryKey: ['fake-users'] })

  const createProfile = useMutation({
    mutationFn: (v: { userId: number; kind: 'dating' | 'family' }) =>
      api.post<{ data: { id: number } }>(`/fake-users/${v.userId}/publications/${v.kind}`).then((r) => ({ kind: v.kind, id: r.data.id })),
    onSuccess: (p) => { refresh(); setOpened(p) },
    onError: notify.error,
  })
  const remove = useMutation({
    mutationFn: (id: number) => api.delete(`/fake-users/${id}`),
    onSuccess: () => { notify.ok('Удалён вместе с публикациями'); refresh() },
    onError: notify.error,
  })
  const avatar = useMutation({
    mutationFn: (v: { id: number; file: File }) => {
      const fd = new FormData()
      fd.append('avatar', v.file)
      return api.post(`/fake-users/${v.id}/avatar`, fd)
    },
    onSuccess: () => { notify.ok('Аватар обновлён'); refresh() },
    onError: notify.error,
  })

  const profileCell = (u: FakeUser, kind: 'dating' | 'family') => {
    const p = u[kind]
    return p
      ? <a onClick={() => setOpened({ kind, id: p.id })}><StatusTag status={p.status} /> #{p.id}</a>
      : <Button size="small" icon={<PlusOutlined />} loading={createProfile.isPending} onClick={() => createProfile.mutate({ userId: u.id, kind })}>Анкета</Button>
  }

  return (
    <Flex vertical gap={16}>
      <Flex justify="space-between" align="center" wrap gap={12}>
        <Typography.Title level={3} style={{ margin: 0 }}>Фейковые пользователи</Typography.Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreating(true)}>Создать пользователя</Button>
      </Flex>
      <Alert
        type="info"
        showIcon
        message="Чтобы новым пользователям было что посмотреть"
        description={
          <>
            1. Создайте пользователя (ник, пол, возраст, город, аватар). 2. Нажмите «+ Анкета» или «+ Кто он?» / «+ Ищу тебя» — откроется черновик.
            3. В черновике заполните поля, добавьте фото и нажмите <b>«Опубликовать»</b>. Войти за фейкового пользователя нельзя; в статистике он не учитывается.
            Запросы на переписку к фейковым анкетам останутся без ответа.
          </>
        }
      />
      <Table<FakeUser>
        rowKey="id"
        loading={query.isLoading}
        dataSource={query.data}
        pagination={{ pageSize: 30, showSizeChanger: false }}
        locale={{ emptyText: 'Пока никого нет — создайте первого пользователя' }}
        scroll={{ x: 980 }}
        columns={[
          {
            title: 'Пользователь',
            render: (_, u) => (
              <Space>
                <Upload accept="image/jpeg,image/png,image/webp" showUploadList={false} beforeUpload={(file) => { avatar.mutate({ id: u.id, file }); return false }}>
                  <Tooltip title="Сменить аватар"><Avatar src={u.avatar} icon={<UserOutlined />} size={44} style={{ cursor: 'pointer' }} /></Tooltip>
                </Upload>
                <Flex vertical>
                  <Typography.Text strong>{u.nickname}</Typography.Text>
                  <Typography.Text type="secondary">{u.gender === 'female' ? 'Ж' : 'М'}, {u.age} · {u.city ?? '—'}</Typography.Text>
                </Flex>
              </Space>
            ),
          },
          { title: 'Знакомства', width: 140, render: (_, u) => profileCell(u, 'dating') },
          { title: 'Семья', width: 140, render: (_, u) => profileCell(u, 'family') },
          {
            title: 'Посты',
            render: (_, u) => (
              <Flex vertical gap={4}>
                {u.posts.map((p) => (
                  <a key={p.id} onClick={() => setOpened({ kind: 'post', id: p.id })} style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                    <SectionTag section={p.section} /><StatusTag status={p.status} />
                    <Typography.Text ellipsis style={{ maxWidth: 220 }}>{p.description}</Typography.Text>
                  </a>
                ))}
                <Space size={4}>
                  <Button size="small" icon={<PlusOutlined />} onClick={() => setPostTarget({ userId: u.id, section: 'who' })}>{SECTION.who}</Button>
                  <Button size="small" icon={<PlusOutlined />} onClick={() => setPostTarget({ userId: u.id, section: 'search' })}>{SECTION.search}</Button>
                </Space>
              </Flex>
            ),
          },
          {
            title: '',
            width: 60,
            render: (_, u) => (
              <Popconfirm title="Удалить пользователя?" description="Удалятся все его анкеты, посты, комментарии, чаты и фото." okButtonProps={{ danger: true }}
                onConfirm={() => remove.mutate(u.id)}>
                <Button danger size="small" icon={<DeleteOutlined />} aria-label="Удалить" />
              </Popconfirm>
            ),
          },
        ]}
      />
      <CreateUserModal open={creating} onClose={() => setCreating(false)} />
      <NewPostModal target={postTarget} onClose={() => setPostTarget(null)}
        onCreated={(id) => { setPostTarget(null); refresh(); setOpened({ kind: 'post', id }) }} />
      <PublicationDrawer kind={opened?.kind ?? 'post'} id={opened?.id ?? null} onClose={() => { setOpened(null); refresh() }} />
    </Flex>
  )
}
