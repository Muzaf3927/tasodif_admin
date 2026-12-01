import { Card, Descriptions, Empty, Flex, Image, Space, Tag, Typography, type DescriptionsProps } from 'antd'
import type { Publication } from '../api/types'
import { CHILDREN, EDUCATION, GOAL, MARITAL, RELIGIOSITY, fmtDate } from '../labels'
import { SectionTag, StatusTag } from './Tags'
import { UserBriefView } from './UserBriefView'

const text = (v: unknown) => (v === null || v === undefined || v === '' ? '—' : String(v))
const long = (v: unknown) => <span className="pre-wrap">{text(v)}</span>

function fieldItems(p: Publication): DescriptionsProps['items'] {
  const f = p.fields as Record<string, never>
  switch (p.type) {
    case 'dating_profile':
      return [
        { key: 'goal', label: 'Цель', children: GOAL[f.goal] ?? text(f.goal) },
        {
          key: 'interests',
          label: 'Интересы',
          children: (f.interests as { id: number; name: string }[]).map((i) => <Tag key={i.id}>{i.name}</Tag>),
        },
        { key: 'about', label: 'О себе', children: long(f.about), span: 'filled' },
      ]
    case 'family_profile':
      return [
        { key: 'marital', label: 'Семейное положение', children: MARITAL[f.marital_status] },
        { key: 'children', label: 'Дети', children: CHILDREN[f.children] },
        { key: 'partner', label: 'Возраст партнёра', children: `${f.partner_age_min}–${f.partner_age_max}` },
        { key: 'nationality', label: 'Национальность', children: text(f.nationality) },
        { key: 'religiosity', label: 'Религиозность', children: RELIGIOSITY[f.religiosity] ?? '—' },
        { key: 'education', label: 'Образование', children: EDUCATION[f.education] ?? '—' },
        { key: 'job', label: 'Работа', children: text(f.job) },
        { key: 'height', label: 'Рост', children: f.height ? `${f.height} см` : '—' },
        { key: 'blur', label: 'Размыть фото', children: f.blur_photos ? 'Да' : 'Нет' },
        { key: 'about', label: 'О себе', children: long(f.about), span: 'filled' },
        { key: 'looking', label: 'Кого ищу', children: long(f.looking_for), span: 'filled' },
      ]
    case 'post':
      return [
        { key: 'anon', label: 'Анонимно', children: f.is_anonymous ? <Tag color="purple">Да — автор скрыт от пользователей</Tag> : 'Нет' },
        { key: 'city', label: 'Город', children: text(f.city) },
        { key: 'comments', label: 'Комментариев', children: text(f.comments_count) },
        { key: 'description', label: 'Описание', children: long(f.description), span: 'filled' },
      ]
  }
}

/** Публикация целиком, как её видит админ: фото без размытия, все поля, автор с телефоном. */
export function PublicationView({ publication: p, extra }: { publication: Publication; extra?: React.ReactNode }) {
  return (
    <Card
      size="small"
      title={
        <Space wrap>
          <SectionTag section={p.section} />
          <Typography.Text>ID {p.id}</Typography.Text>
          <StatusTag status={p.status} deleted={p.deleted_at} />
          {!!p.pending_reports && <Tag color="red">Жалоб: {p.pending_reports}</Tag>}
        </Space>
      }
      extra={extra}
    >
      <Flex vertical gap={16}>
        <UserBriefView user={p.author} />

        {p.photos.length ? (
          <div className="photo-strip">
            <Image.PreviewGroup>
              {p.photos.map((ph) => (
                <Image key={ph.id} src={ph.url} width={120} height={120} />
              ))}
            </Image.PreviewGroup>
          </div>
        ) : (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Без фото" style={{ margin: 0 }} />
        )}

        {p.reject_reason && p.status === 'rejected' && (
          <Typography.Text type="danger">Причина отказа: {p.reject_reason}</Typography.Text>
        )}

        <Descriptions size="small" column={{ xs: 1, sm: 2 }} bordered items={fieldItems(p)} />

        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          Создано {fmtDate(p.created_at)} · Опубликовано {fmtDate(p.published_at)}
          {p.deleted_at && ` · Удалено ${fmtDate(p.deleted_at)}`}
        </Typography.Text>
      </Flex>
    </Card>
  )
}
