import { Button, Flex, Form, Input, InputNumber, Modal, Popconfirm, Segmented, Space, Switch, Table, Tag, Typography } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { DictionaryItem } from '../api/types'
import { useNotify } from '../hooks'

type Dict = 'interests' | 'nationalities' | 'cities'
const TITLES: Record<Dict, string> = { interests: 'Интересы', nationalities: 'Национальности', cities: 'Города' }

export function DictionariesPage() {
  const [dict, setDict] = useState<Dict>('interests')
  const [editing, setEditing] = useState<DictionaryItem | 'new' | null>(null)
  const [form] = Form.useForm()
  const qc = useQueryClient()
  const notify = useNotify()
  const isCity = dict === 'cities'

  const query = useQuery({
    queryKey: ['dict', dict],
    queryFn: () => api.get<{ data: DictionaryItem[] }>(`/dictionaries/${dict}`).then((r) => r.data),
  })
  const refresh = () => { qc.invalidateQueries({ queryKey: ['dict', dict] }); qc.invalidateQueries({ queryKey: ['public-dict'] }) }

  const save = useMutation({
    mutationFn: (v: Partial<DictionaryItem>) =>
      editing === 'new' ? api.post(`/dictionaries/${dict}`, v) : api.patch(`/dictionaries/${dict}/${(editing as DictionaryItem).id}`, v),
    onSuccess: () => { notify.ok('Сохранено'); setEditing(null); refresh() },
    onError: notify.error,
  })
  const toggle = useMutation({
    mutationFn: (item: DictionaryItem) => api.patch(`/dictionaries/${dict}/${item.id}`, { is_active: !item.is_active }),
    onSuccess: refresh,
    onError: notify.error,
  })
  const remove = useMutation({
    mutationFn: (item: DictionaryItem) => api.delete(`/dictionaries/${dict}/${item.id}`),
    onSuccess: () => { notify.ok('Город удалён'); refresh() },
    onError: notify.error,
  })

  useEffect(() => {
    if (editing === 'new') form.setFieldsValue({ name_ru: '', name_uz: '', sort: (query.data?.length ?? 0), lat: undefined, lng: undefined })
    else if (editing) form.setFieldsValue(editing)
  }, [editing, form, query.data])

  return (
    <Flex vertical gap={16}>
      <Flex justify="space-between" align="center" wrap gap={12}>
        <Typography.Title level={3} style={{ margin: 0 }}>Справочники</Typography.Title>
        <Space wrap>
          <Segmented value={dict} onChange={(v) => setDict(v as Dict)} options={(Object.keys(TITLES) as Dict[]).map((k) => ({ value: k, label: TITLES[k] }))} />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing('new')}>Добавить</Button>
        </Space>
      </Flex>
      {!isCity && (
        <Typography.Text type="secondary">
          Значения не удаляются, а выключаются: они уже выбраны в анкетах. Выключенные не показываются в приложении.
        </Typography.Text>
      )}
      {isCity && (
        <Typography.Text type="secondary">Город пользователя — ближайший к его координатам из этого списка.</Typography.Text>
      )}
      <Table<DictionaryItem>
        rowKey="id"
        size="middle"
        loading={query.isLoading}
        dataSource={query.data}
        pagination={false}
        scroll={{ x: 640 }}
        columns={[
          { title: '№', dataIndex: 'sort', width: 60 },
          { title: 'Русский', dataIndex: 'name_ru' },
          { title: 'Oʻzbekcha', dataIndex: 'name_uz' },
          ...(isCity
            ? [{ title: 'Координаты', width: 180, render: (_: unknown, i: DictionaryItem) => `${i.lat?.toFixed(4)}, ${i.lng?.toFixed(4)}` }]
            : [{
                title: 'Показывать', width: 120,
                render: (_: unknown, i: DictionaryItem) => <Switch checked={i.is_active} onChange={() => toggle.mutate(i)} />,
              }]),
          {
            title: '', width: 170,
            render: (_, i) => (
              <Space>
                <Button size="small" onClick={() => setEditing(i)}>Изменить</Button>
                {isCity && (
                  <Popconfirm title={`Удалить город ${i.name_ru}?`} okButtonProps={{ danger: true }} onConfirm={() => remove.mutate(i)}>
                    <Button size="small" danger>Удалить</Button>
                  </Popconfirm>
                )}
                {!isCity && !i.is_active && <Tag>выключен</Tag>}
              </Space>
            ),
          },
        ]}
      />
      <Modal
        open={editing !== null}
        title={editing === 'new' ? `Новое значение: ${TITLES[dict]}` : 'Изменить'}
        okText="Сохранить"
        confirmLoading={save.isPending}
        onCancel={() => setEditing(null)}
        onOk={() => form.submit()}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" onFinish={(v) => save.mutate(v)}>
          <Form.Item name="name_ru" label="Название (русский)" rules={[{ required: true, whitespace: true }]}><Input maxLength={100} /></Form.Item>
          <Form.Item name="name_uz" label="Название (oʻzbekcha, латиница)" rules={[{ required: true, whitespace: true }]}><Input maxLength={100} /></Form.Item>
          <Form.Item name="sort" label="Порядок"><InputNumber min={0} max={10000} /></Form.Item>
          {isCity && (
            <Space>
              <Form.Item name="lat" label="Широта" rules={[{ required: true }]}><InputNumber min={-90} max={90} step={0.0001} /></Form.Item>
              <Form.Item name="lng" label="Долгота" rules={[{ required: true }]}><InputNumber min={-180} max={180} step={0.0001} /></Form.Item>
            </Space>
          )}
        </Form>
      </Modal>
    </Flex>
  )
}
