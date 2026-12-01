import { Form, Input, InputNumber, Modal, Radio } from 'antd'
import { useEffect } from 'react'

/** Модалка «введите причину» (отклонение заявки, комментарий к решению). */
export function ReasonModal(props: {
  open: boolean
  title: string
  label?: string
  required?: boolean
  okText?: string
  danger?: boolean
  loading?: boolean
  onCancel: () => void
  onSubmit: (reason: string) => void
}) {
  const [form] = Form.useForm<{ reason: string }>()
  useEffect(() => {
    if (props.open) form.resetFields()
  }, [props.open, form])

  return (
    <Modal
      open={props.open}
      title={props.title}
      okText={props.okText ?? 'Подтвердить'}
      okButtonProps={{ danger: props.danger, loading: props.loading }}
      onCancel={props.onCancel}
      onOk={() => form.submit()}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" onFinish={(v) => props.onSubmit(v.reason?.trim() ?? '')}>
        <Form.Item
          name="reason"
          label={props.label ?? 'Причина'}
          rules={props.required ? [{ required: true, whitespace: true, message: 'Укажите причину' }] : []}
        >
          <Input.TextArea rows={4} maxLength={1000} showCount autoFocus />
        </Form.Item>
      </Form>
    </Modal>
  )
}

/** Бан: причина + срок (дней) или навсегда. */
export function BanModal(props: {
  open: boolean
  nickname?: string
  loading?: boolean
  onCancel: () => void
  onSubmit: (v: { reason: string; days: number | null }) => void
}) {
  const [form] = Form.useForm<{ reason: string; term: 'days' | 'forever'; days: number }>()
  const term = Form.useWatch('term', form)
  useEffect(() => {
    if (props.open) form.setFieldsValue({ reason: '', term: 'days', days: 7 })
  }, [props.open, form])

  return (
    <Modal
      open={props.open}
      title={`Забанить${props.nickname ? ` ${props.nickname}` : ''}`}
      okText="Забанить"
      okButtonProps={{ danger: true, loading: props.loading }}
      onCancel={props.onCancel}
      onOk={() => form.submit()}
      destroyOnHidden
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={(v) => props.onSubmit({ reason: v.reason.trim(), days: v.term === 'forever' ? null : v.days })}
      >
        <Form.Item name="reason" label="Причина (увидит пользователь)" rules={[{ required: true, whitespace: true, message: 'Укажите причину' }]}>
          <Input.TextArea rows={3} maxLength={500} showCount />
        </Form.Item>
        <Form.Item name="term" label="Срок">
          <Radio.Group
            options={[
              { value: 'days', label: 'На срок' },
              { value: 'forever', label: 'Навсегда' },
            ]}
          />
        </Form.Item>
        {term !== 'forever' && (
          <Form.Item name="days" label="Дней" rules={[{ required: true }]}>
            <InputNumber min={1} max={3650} />
          </Form.Item>
        )}
      </Form>
    </Modal>
  )
}
