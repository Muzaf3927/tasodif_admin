import { Avatar, Flex, Space, Tag, Typography } from 'antd'
import { UserOutlined } from '@ant-design/icons'
import { Link } from 'react-router'
import type { UserBrief } from '../api/types'
import { fmtDate } from '../labels'

/** Пользователь в админке: ник, телефон, Telegram, возраст, город, бан/удаление. */
export function UserBriefView({ user, compact = false }: { user: UserBrief; compact?: boolean }) {
  return (
    <Flex gap={12} align="center">
      <Avatar src={user.avatar_url ?? undefined} icon={<UserOutlined />} size={compact ? 32 : 44} />
      <div style={{ minWidth: 0 }}>
        <Space size={6} wrap>
          <Link to={`/users/${user.id}`}>
            <Typography.Text strong>{user.nickname}</Typography.Text>
          </Link>
          <Typography.Text type="secondary">#{user.id}</Typography.Text>
          {user.is_fake && <Tag color="geekblue">Фейк</Tag>}
          {user.is_banned && <Tag color="red">Забанен</Tag>}
          {user.deleted_at && <Tag color="volcano">Удалён</Tag>}
        </Space>
        <div>
          <Typography.Text type="secondary" copyable={{ text: user.phone }}>
            {user.phone}
          </Typography.Text>
          {user.telegram_username && (
            <Typography.Text type="secondary">
              {' · '}
              <a href={`https://t.me/${user.telegram_username}`} target="_blank" rel="noreferrer">@{user.telegram_username}</a>
            </Typography.Text>
          )}
          {!compact && user.telegram_blocked && <Tag color="orange" style={{ marginLeft: 6 }}>Бот заблокирован</Tag>}
          {!compact && (
            <Typography.Text type="secondary">
              {' · '}
              {user.gender === 'male' ? 'М' : 'Ж'}, {user.age} · {user.city ?? 'город не определён'}
            </Typography.Text>
          )}
        </div>
        {!compact && user.is_banned && (
          <Typography.Text type="danger" style={{ fontSize: 12 }}>
            Бан до {fmtDate(user.banned_until)}: {user.ban_reason}
          </Typography.Text>
        )}
      </div>
    </Flex>
  )
}
