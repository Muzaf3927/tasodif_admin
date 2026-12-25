import { Alert, Avatar, Button, DatePicker, Flex, Form, Input, Modal, Popconfirm, Select, Space, Table, Tag, Typography } from 'antd'
import { DeleteOutlined, EditOutlined, PlusOutlined, UserOutlined } from '@ant-design/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import dayjs, { type Dayjs } from 'dayjs'
import { useState } from 'react'
import { Link } from 'react-router'
import { api } from '../api/client'
import { StatusTag } from '../components/Tags'
import { useNotify } from '../hooks'
import { fmtDate } from '../labels'

interface TestUser {
  id: number
  nickname: string
  gender: 'male' | 'female'
  age: number
  birth_date: string
  city_id: number | null
  city: string | null
  locale: 'ru' | 'uz'
  login_code: string | null
  avatar: string | null
  is_banned: boolean
  deleted_at: string | null
  last_seen_at: string | null
  created_at: string
  dating: string | null
  family: string | null
  posts: number
}

interface FormValues {
  nickname: string
  gender: 'male' | 'female'
  birth_date: Dayjs
  city_id: number
  locale: 'ru' | 'uz'
  login_code: string
}

/** Создать или изменить тестовый аккаунт (editing = null — новый). */
function TestUserModal({ open, editing, onClose }: { open: boolean; editing: TestUser | null; onClose: () => void }) {
  const [form] = Form.useForm<FormValues>()
  const qc = useQueryClient()
  const notify = useNotify()
  const cities = useQuery({
    queryKey: ['dict', 'cities'],
    enabled: open,
    queryFn: () => api.get<{ data: { id: number; name_ru: string }[] }>('/dictionaries/cities').then((r) => r.data.map((c) => ({ value: c.id, label: c.name_ru }))),
  })
  const save = useMutation({
    mutationFn: (v: FormValues) => {
      const body = { ...v, birth_date: v.birth_date.format('YYYY-MM-DD') }
      return editing ? api.patch(`/test-users/${editing.id}`, body) : api.post('/test-users', body)
    },
    onSuccess: () => {
      notify.ok(editing ? 'Сохранено' : 'Тестовый аккаунт создан')
      qc.invalidateQueries({ queryKey: ['test-users'] })
      onClose()
    },
    onError: notify.error,
  })

  return (
    <Modal
      open={open}
      title={editing ? `Изменить — ${editing.nickname}` : 'Новый тестовый аккаунт'}
      okText={editing ? 'Сохранить' : 'Создать'}
      onOk={form.submit}
      confirmLoading={save.isPending}
      onCancel={onClose}
      destroyOnHidden
      afterOpenChange={(o) => {
        if (!o) return
        form.resetFields()
        if (editing) {
          form.setFieldsValue({
            nickname: editing.nickname, gender: editing.gender, birth_date: dayjs(editing.birth_date),
            city_id: editing.city_id ?? undefined, locale: editing.locale, login_code: editing.login_code ?? '',
          })
        }
      }}
    >
      <Form form={form} layout="vertical" onFinish={save.mutate} initialValues={{ locale: 'ru' }}>
        <Form.Item
          name="login_code"
          label="Код для входа"
          extra="4–8 цифр. Проверяющий вводит его в приложении: «Вход по коду» на экране входа."
          rules={[{ required: true, pattern: /^\d{4,8}$/, message: 'От 4 до 8 цифр' }]}
        >
          <Input inputMode="numeric" maxLength={8} placeholder="например, 3927" />
        </Form.Item>
        <Form.Item name="nickname" label="Ник" rules={[{ required: true, pattern: /^[A-Za-z0-9_.]{3,20}$/, message: 'Латиница, цифры, _ и . — от 3 до 20' }]}>
          <Input maxLength={20} />
        </Form.Item>
        <Space wrap>
          <Form.Item name="gender" label="Пол" rules={[{ required: true, message: 'Выберите пол' }]}>
            <Select style={{ width: 150 }} options={[{ value: 'male', label: 'Мужской' }, { value: 'female', label: 'Женский' }]} />
          </Form.Item>
          <Form.Item name="birth_date" label="Дата рождения (18+)" rules={[{ required: true, message: 'Укажите дату' }]}>
            <DatePicker format="DD.MM.YYYY" disabledDate={(d) => d.isAfter(dayjs().subtract(18, 'year'))} defaultPickerValue={dayjs().subtract(25, 'year')} />
          </Form.Item>
        </Space>
        <Space wrap>
          <Form.Item name="city_id" label="Город" rules={[{ required: true, message: 'Выберите город' }]}>
            <Select style={{ width: 220 }} showSearch optionFilterProp="label" options={cities.data} loading={cities.isLoading} />
          </Form.Item>
          <Form.Item name="locale" label="Язык">
            <Select style={{ width: 130 }} options={[{ value: 'ru', label: 'Русский' }, { value: 'uz', label: 'Oʻzbekcha' }]} />
          </Form.Item>
        </Space>
      </Form>
    </Modal>
  )
}

/**
 * Тестовые аккаунты для проверки приложения в Google Play / App Store.
 * Вход в приложении — по коду, без Telegram. Анкеты и посты заполняются в самом приложении.
 */
export function TestUsersPage() {
  const qc = useQueryClient()
  const notify = useNotify()
  const [modal, setModal] = useState<{ editing: TestUser | null } | null>(null)

  const query = useQuery({ queryKey: ['test-users'], queryFn: () => api.get<{ data: TestUser[] }>('/test-users').then((r) => r.data) })
  const remove = useMutation({
    mutationFn: (id: number) => api.delete(`/test-users/${id}`),
    onSuccess: () => { notify.ok('Удалён вместе с публикациями'); qc.invalidateQueries({ queryKey: ['test-users'] }) },
    onError: notify.error,
  })

  return (
    <Flex vertical gap={16}>
      <Flex justify="space-between" align="center" wrap gap={12}>
        <Typography.Title level={3} style={{ margin: 0 }}>Тестовые аккаунты</Typography.Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModal({ editing: null })}>Создать</Button>
      </Flex>
      <Alert
        type="info"
        showIcon
        message="Для проверки приложения в Google Play и App Store"
        description={
          <>
            Проверяющие не могут войти через Telegram, поэтому дайте им код: в приложении на экране входа внизу есть <b>«Вход по коду»</b>.
            Анкеты, фото и посты заполняются в самом приложении (после входа по коду) и проходят обычную модерацию.
            Местоположение — центр выбранного города (геолокация телефона не применяется). В статистике не учитываются.
            Коды указывайте в Play Console → «Доступ к приложению» и в App Store Connect → «Примечания для проверки».
          </>
        }
      />
      <Table<TestUser>
        rowKey="id"
        loading={query.isLoading}
        dataSource={query.data}
        pagination={false}
        locale={{ emptyText: 'Пока нет — создайте тестовый аккаунт' }}
        scroll={{ x: 820 }}
        columns={[
          {
            title: 'Аккаунт',
            render: (_, u) => (
              <Space>
                <Avatar src={u.avatar} icon={<UserOutlined />} size={40} />
                <Flex vertical>
                  <Space size={6} wrap>
                    <Link to={`/users/${u.id}`}><Typography.Text strong>{u.nickname}</Typography.Text></Link>
                    {u.deleted_at && <Tag color="volcano">Удалил аккаунт</Tag>}
                    {u.is_banned && <Tag color="red">Забанен</Tag>}
                  </Space>
                  <Typography.Text type="secondary">{u.gender === 'female' ? 'Ж' : 'М'}, {u.age} · {u.city ?? '—'}</Typography.Text>
                </Flex>
              </Space>
            ),
          },
          {
            title: 'Код',
            width: 110,
            render: (_, u) => u.login_code
              ? <Typography.Text strong copyable style={{ fontSize: 16, letterSpacing: 1 }}>{u.login_code}</Typography.Text>
              : '—',
          },
          {
            title: 'Публикации',
            width: 230,
            render: (_, u) => (
              <Flex vertical gap={2}>
                <span>Знакомства: {u.dating ? <StatusTag status={u.dating} /> : '—'}</span>
                <span>Семья: {u.family ? <StatusTag status={u.family} /> : '—'}</span>
                <span>Постов: {u.posts}</span>
              </Flex>
            ),
          },
          { title: 'Был(а) в сети', width: 150, render: (_, u) => fmtDate(u.last_seen_at) },
          {
            title: '',
            width: 96,
            render: (_, u) => (
              <Space>
                <Button size="small" icon={<EditOutlined />} aria-label="Изменить" onClick={() => setModal({ editing: u })} />
                <Popconfirm
                  title="Удалить тестовый аккаунт?"
                  description="Удалятся его анкеты, посты, комментарии, чаты и фото."
                  okButtonProps={{ danger: true }}
                  onConfirm={() => remove.mutate(u.id)}
                >
                  <Button danger size="small" icon={<DeleteOutlined />} aria-label="Удалить" />
                </Popconfirm>
              </Space>
            ),
          },
        ]}
      />
      <TestUserModal open={modal !== null} editing={modal?.editing ?? null} onClose={() => setModal(null)} />
    </Flex>
  )
}
