import { Button, Divider, Drawer, Flex, Form, Image, Input, InputNumber, Popconfirm, Select, Space, Spin, Switch, Typography, Upload } from 'antd'
import { ArrowDownOutlined, ArrowUpOutlined, DeleteOutlined, PlusOutlined } from '@ant-design/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { Publication } from '../api/types'
import { useNotify } from '../hooks'
import { CHILDREN, EDUCATION, GOAL, MARITAL, RELIGIOSITY, options } from '../labels'
import { PublicationView } from './PublicationView'
import { ReasonModal } from './Prompts'

type Kind = 'dating' | 'family' | 'post'
type Action = 'hide' | 'unhide' | 'publish' | 'delete' | 'restore'

/** Справочник из публичного API приложения (доступен и модератору). */
const usePublicDictionary = (name: 'interests' | 'nationalities') =>
  useQuery({
    queryKey: ['public-dict', name],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const r = await fetch(`/api/v1/${name}`, { headers: { Accept: 'application/json', 'Accept-Language': 'ru' } })
      return ((await r.json()).data as { id: number; name: string }[]).map((i) => ({ value: i.id, label: i.name }))
    },
  })

function EditForm({ kind, p, onSave, saving }: { kind: Kind; p: Publication; onSave: (v: Record<string, unknown>) => void; saving: boolean }) {
  const [form] = Form.useForm()
  const interests = usePublicDictionary('interests')
  const nationalities = usePublicDictionary('nationalities')

  useEffect(() => {
    const f = p.fields as Record<string, unknown>
    form.setFieldsValue(kind === 'dating' ? { ...f, interest_ids: (f.interests as { id: number }[]).map((i) => i.id) } : f)
  }, [p, kind, form])

  return (
    <Form form={form} layout="vertical" onFinish={onSave}>
      {kind === 'dating' && (
        <>
          <Form.Item name="goal" label="Цель"><Select options={options(GOAL)} /></Form.Item>
          <Form.Item name="interest_ids" label="Интересы (3–10)" rules={[{ type: 'array', min: 3, max: 10, message: 'От 3 до 10' }]}>
            <Select mode="multiple" options={interests.data} loading={interests.isLoading} optionFilterProp="label" />
          </Form.Item>
          <Form.Item name="about" label="О себе"><Input.TextArea rows={4} maxLength={500} showCount /></Form.Item>
        </>
      )}
      {kind === 'family' && (
        <>
          <Space wrap>
            <Form.Item name="marital_status" label="Семейное положение"><Select options={options(MARITAL)} style={{ width: 240 }} /></Form.Item>
            <Form.Item name="children" label="Дети"><Select options={options(CHILDREN)} style={{ width: 220 }} /></Form.Item>
          </Space>
          <Space wrap>
            <Form.Item name="partner_age_min" label="Возраст партнёра от"><InputNumber min={18} max={99} /></Form.Item>
            <Form.Item name="partner_age_max" label="до"><InputNumber min={18} max={99} /></Form.Item>
            <Form.Item name="height" label="Рост, см"><InputNumber min={100} max={250} /></Form.Item>
          </Space>
          <Space wrap>
            <Form.Item name="nationality_id" label="Национальность">
              <Select allowClear options={nationalities.data} style={{ width: 200 }} />
            </Form.Item>
            <Form.Item name="religiosity" label="Религиозность"><Select allowClear options={options(RELIGIOSITY)} style={{ width: 170 }} /></Form.Item>
            <Form.Item name="education" label="Образование"><Select allowClear options={options(EDUCATION)} style={{ width: 210 }} /></Form.Item>
          </Space>
          <Form.Item name="job" label="Работа"><Input maxLength={100} /></Form.Item>
          <Form.Item name="about" label="О себе"><Input.TextArea rows={4} maxLength={1000} showCount /></Form.Item>
          <Form.Item name="looking_for" label="Кого ищу"><Input.TextArea rows={4} maxLength={1000} showCount /></Form.Item>
          <Form.Item name="blur_photos" label="Размыть фото" valuePropName="checked"><Switch /></Form.Item>
        </>
      )}
      {kind === 'post' && (
        <>
          <Form.Item name="description" label="Описание" rules={[{ required: true }]}><Input.TextArea rows={5} maxLength={1000} showCount /></Form.Item>
          <Form.Item name="is_anonymous" label="Анонимно" valuePropName="checked"><Switch /></Form.Item>
        </>
      )}
      <Button type="primary" htmlType="submit" loading={saving}>Сохранить изменения</Button>
    </Form>
  )
}

function PhotoManager({ kind, p, onChange }: { kind: Kind; p: Publication; onChange: () => void }) {
  const notify = useNotify()
  const reorder = useMutation({
    mutationFn: (ids: number[]) => api.patch(`/publications/${kind}/${p.id}`, { photo_ids: ids }),
    onSuccess: onChange,
    onError: notify.error,
  })
  const upload = useMutation({
    mutationFn: (file: File) => {
      const fd = new FormData()
      fd.append('photo', file)
      return api.post(`/publications/${kind}/${p.id}/photos`, fd)
    },
    onSuccess: () => { notify.ok('Фото добавлено'); onChange() },
    onError: notify.error,
  })
  const ids = p.photos.map((ph) => ph.id)
  const move = (i: number, d: -1 | 1) => {
    const next = [...ids]
    ;[next[i], next[i + d]] = [next[i + d], next[i]]
    reorder.mutate(next)
  }
  const max = kind === 'post' ? 1 : 3

  return (
    <Flex gap={12} wrap>
      {p.photos.map((ph, i) => (
        <Flex key={ph.id} vertical gap={4} align="center">
          <Image src={ph.url} width={96} height={96} style={{ objectFit: 'cover', borderRadius: 8 }} />
          <Space size={2}>
            <Button size="small" icon={<ArrowUpOutlined rotate={-90} />} disabled={i === 0} onClick={() => move(i, -1)} aria-label="Левее" />
            <Popconfirm
              title="Удалить фото?"
              okButtonProps={{ danger: true }}
              disabled={kind === 'dating' && ids.length <= 1}
              onConfirm={() => reorder.mutate(ids.filter((x) => x !== ph.id))}
            >
              <Button size="small" danger icon={<DeleteOutlined />} disabled={kind === 'dating' && ids.length <= 1} aria-label="Удалить" />
            </Popconfirm>
            <Button size="small" icon={<ArrowDownOutlined rotate={-90} />} disabled={i === ids.length - 1} onClick={() => move(i, 1)} aria-label="Правее" />
          </Space>
          {i === 0 && <Typography.Text type="secondary" style={{ fontSize: 12 }}>главное</Typography.Text>}
        </Flex>
      ))}
      {ids.length < max && (
        <Upload
          accept="image/jpeg,image/png,image/webp"
          showUploadList={false}
          beforeUpload={(file) => { upload.mutate(file); return false }}
        >
          <Button icon={<PlusOutlined />} loading={upload.isPending} style={{ width: 96, height: 96 }}>Фото</Button>
        </Upload>
      )}
    </Flex>
  )
}

export function PublicationDrawer({ kind, id, onClose }: { kind: Kind; id: number | null; onClose: () => void }) {
  const qc = useQueryClient()
  const notify = useNotify()
  const [action, setAction] = useState<Action | null>(null)

  const query = useQuery({
    queryKey: ['publication', kind, id],
    enabled: id !== null,
    queryFn: () => api.get<{ data: Publication }>(`/publications/${kind}/${id}`).then((r) => r.data),
  })
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['publication', kind, id] })
    qc.invalidateQueries({ queryKey: ['publications'] })
  }
  const save = useMutation({
    mutationFn: (v: Record<string, unknown>) => api.patch(`/publications/${kind}/${id}`, v),
    onSuccess: () => { notify.ok('Сохранено'); refresh() },
    onError: notify.error,
  })
  const act = useMutation({
    mutationFn: (v: { action: Action; reason: string }) => api.post(`/publications/${kind}/${id}/action`, v),
    onSuccess: () => { notify.ok('Готово'); setAction(null); refresh() },
    onError: notify.error,
  })

  const p = query.data
  const actions: { key: Action; label: string; danger?: boolean; show: boolean }[] = p
    ? [
        { key: 'publish', label: 'Опубликовать', show: !p.deleted_at && (p.status === 'draft' || p.status === 'rejected') },
        { key: 'hide', label: 'Скрыть', show: !p.deleted_at && p.status === 'published' },
        { key: 'unhide', label: 'Показать снова', show: !p.deleted_at && p.status === 'hidden' },
        { key: 'delete', label: 'Удалить', danger: true, show: !p.deleted_at },
        { key: 'restore', label: 'Восстановить', show: !!p.deleted_at },
      ]
    : []

  return (
    <Drawer open={id !== null} onClose={onClose} size={760} title={p ? `Публикация #${p.id}` : 'Публикация'} destroyOnHidden>
      {query.isLoading && <Spin />}
      {p && (
        <Flex vertical gap={16}>
          <Space wrap>
            {actions.filter((a) => a.show).map((a) => (
              <Button key={a.key} danger={a.danger} onClick={() => setAction(a.key)}>{a.label}</Button>
            ))}
          </Space>
          <PublicationView publication={p} />
          <Divider titlePlacement="start">Фото</Divider>
          <PhotoManager kind={kind} p={p} onChange={refresh} />
          <Divider titlePlacement="start">Изменить по просьбе пользователя</Divider>
          <EditForm kind={kind} p={p} saving={save.isPending} onSave={(v) => save.mutate(v)} />
        </Flex>
      )}
      <ReasonModal
        open={action !== null}
        title={actions.find((a) => a.key === action)?.label ?? ''}
        label="Комментарий (для журнала)"
        danger={action === 'delete'}
        loading={act.isPending}
        onCancel={() => setAction(null)}
        onSubmit={(reason) => action && act.mutate({ action, reason })}
      />
    </Drawer>
  )
}
