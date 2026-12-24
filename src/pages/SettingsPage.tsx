import { Alert, Button, Card, Flex, Form, Input, Spin, Tabs, Typography } from 'antd'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { api } from '../api/client'
import type { Settings } from '../api/types'
import { useNotify } from '../hooks'

const TEXTS: { key: keyof Settings; title: string; hint: string }[] = [
  { key: 'rules', title: 'Правила', hint: 'Раздел «Поддержка» → «Правила»' },
  { key: 'faq', title: 'Частые вопросы', hint: 'Раздел «Поддержка» → «Частые вопросы»' },
  { key: 'warning_who', title: 'Предупреждение «Кто он?»', hint: 'Показывается при первом входе в раздел, нужно принять' },
  { key: 'warning_search', title: 'Предупреждение «Ищу тебя»', hint: 'Показывается при первом входе в раздел, нужно принять' },
]

export function SettingsPage() {
  const [form] = Form.useForm<Settings>()
  const qc = useQueryClient()
  const notify = useNotify()
  const query = useQuery({ queryKey: ['settings'], queryFn: () => api.get<{ data: Settings }>('/settings').then((r) => r.data) })
  const save = useMutation({
    mutationFn: (v: Settings) => api.patch('/settings', v),
    onSuccess: () => { notify.ok('Настройки сохранены — приложение получит их сразу'); qc.invalidateQueries({ queryKey: ['settings'] }) },
    onError: notify.error,
  })

  useEffect(() => {
    if (query.data) form.setFieldsValue(query.data)
  }, [query.data, form])

  const username = Form.useWatch('telegram_username', form)

  if (query.isLoading) return <Spin />

  return (
    <Form form={form} layout="vertical" onFinish={(v) => save.mutate(v)}>
      <Flex vertical gap={16}>
        <Flex justify="space-between" align="center">
          <Typography.Title level={3} style={{ margin: 0 }}>Настройки</Typography.Title>
          <Button type="primary" htmlType="submit" loading={save.isPending}>Сохранить</Button>
        </Flex>

        <Card size="small" title="Telegram">
          <Form.Item
            name="telegram_username"
            label="Username администратора (без @)"
            extra="Аккаунт поддержки (не бот): сюда пользователи пишут «Изменить» и «Написать в поддержку»."
            rules={[{ required: true }, { pattern: /^[A-Za-z0-9_]{5,32}$/, message: '5–32 символа: латиница, цифры, _' }]}
          >
            <Input addonBefore="t.me/" style={{ maxWidth: 360 }} />
          </Form.Item>
          {username && <Alert type="info" title={<>Пример ссылки: <a href={`https://t.me/${username}`} target="_blank" rel="noreferrer">t.me/{username}</a></>} />}
        </Card>

        <Card size="small" title="Тексты (на двух языках)">
          <Tabs
            items={TEXTS.map((t) => ({
              key: t.key,
              label: t.title,
              children: (
                <>
                  <Typography.Paragraph type="secondary">{t.hint}</Typography.Paragraph>
                  <Form.Item name={[t.key, 'ru']} label="Русский" rules={[{ required: true, whitespace: true }]}>
                    <Input.TextArea autoSize={{ minRows: 4, maxRows: 16 }} />
                  </Form.Item>
                  <Form.Item name={[t.key, 'uz']} label="Oʻzbekcha" rules={[{ required: true, whitespace: true }]}>
                    <Input.TextArea autoSize={{ minRows: 4, maxRows: 16 }} />
                  </Form.Item>
                </>
              ),
            }))}
          />
        </Card>
      </Flex>
    </Form>
  )
}
