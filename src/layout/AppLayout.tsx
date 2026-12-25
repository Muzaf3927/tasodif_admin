import { Badge, Button, Flex, Layout, Menu, Space, Spin, Tag, Typography, theme } from 'antd'
import {
  AuditOutlined, BarChartOutlined, ExperimentOutlined, BookOutlined, CommentOutlined, FileTextOutlined, LogoutOutlined,
  MoonOutlined, RobotOutlined, SafetyOutlined, SettingOutlined, SunOutlined, TeamOutlined, WarningOutlined,
} from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router'
import { api } from '../api/client'
import type { Paginated } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { ROLE } from '../labels'
import { useThemeMode } from '../theme'

/** Сколько ждёт решения — для значков в меню (обновляется раз в 30 секунд). */
function useQueueCounters(enabled: boolean) {
  return useQuery({
    queryKey: ['counters'],
    enabled,
    refetchInterval: 30_000,
    queryFn: async () => {
      const [requests, reports] = await Promise.all([
        api.get<Paginated<unknown>>('/moderation-requests', { per_page: 1 }),
        api.get<Paginated<unknown>>('/reports', { per_page: 1 }),
      ])
      return { requests: requests.meta.total, reports: reports.meta.total }
    },
  })
}

export function AppLayout() {
  const { admin, loading, isAdmin, logout } = useAuth()
  const { mode, toggle } = useThemeMode()
  const navigate = useNavigate()
  const location = useLocation()
  const { token } = theme.useToken()
  const counters = useQueueCounters(Boolean(admin)).data

  if (loading) return <Flex justify="center" align="center" style={{ minHeight: '100vh' }}><Spin size="large" /></Flex>
  if (!admin) return <Navigate to="/login" replace state={{ from: location.pathname }} />

  const badge = (label: string, count?: number) => (
    <Flex justify="space-between" align="center">
      {label}
      {!!count && <Badge count={count} overflowCount={999} />}
    </Flex>
  )

  const items = [
    isAdmin && { key: '/', icon: <BarChartOutlined />, label: 'Статистика' },
    { key: '/requests', icon: <AuditOutlined />, label: badge('Заявки', counters?.requests) },
    { key: '/reports', icon: <WarningOutlined />, label: badge('Жалобы', counters?.reports) },
    { key: '/publications', icon: <FileTextOutlined />, label: 'Публикации' },
    { key: '/comments', icon: <CommentOutlined />, label: 'Комментарии' },
    { key: '/users', icon: <TeamOutlined />, label: 'Пользователи' },
    isAdmin && { key: '/fake-users', icon: <RobotOutlined />, label: 'Фейковые пользователи' },
    isAdmin && { key: '/test-users', icon: <ExperimentOutlined />, label: 'Тестовые аккаунты' },
    isAdmin && { key: '/dictionaries', icon: <BookOutlined />, label: 'Справочники' },
    isAdmin && { key: '/settings', icon: <SettingOutlined />, label: 'Настройки' },
    isAdmin && { key: '/admins', icon: <SafetyOutlined />, label: 'Админы и журнал' },
  ].filter(Boolean) as { key: string; icon: React.ReactNode; label: React.ReactNode }[]

  const selected = items
    .map((i) => i.key)
    .filter((k) => (k === '/' ? location.pathname === '/' : location.pathname.startsWith(k)))

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Layout.Sider breakpoint="lg" collapsedWidth={0} width={232} theme={mode} style={{ borderRight: `1px solid ${token.colorBorderSecondary}` }}>
        <div style={{ padding: '20px 24px 12px' }}>
          <Typography.Title level={4} style={{ margin: 0, color: token.colorPrimary }}>Tasodif</Typography.Title>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>Панель администратора</Typography.Text>
        </div>
        <Menu mode="inline" theme={mode} selectedKeys={selected} items={items} onClick={(e) => navigate(e.key)} style={{ borderInlineEnd: 0 }} />
      </Layout.Sider>
      <Layout>
        <Layout.Header style={{ background: token.colorBgContainer, padding: '0 16px', borderBottom: `1px solid ${token.colorBorderSecondary}` }}>
          <Flex justify="flex-end" align="center" style={{ height: '100%' }} gap={8}>
            <Space>
              <Typography.Text strong>{admin.login}</Typography.Text>
              <Tag color={isAdmin ? 'magenta' : 'blue'}>{ROLE[admin.role]}</Tag>
            </Space>
            <Button type="text" aria-label="Сменить тему" icon={mode === 'dark' ? <SunOutlined /> : <MoonOutlined />} onClick={toggle} />
            <Button type="text" icon={<LogoutOutlined />} onClick={() => logout().then(() => navigate('/login'))}>
              Выйти
            </Button>
          </Flex>
        </Layout.Header>
        <Layout.Content style={{ padding: 16, maxWidth: 1400, width: '100%', margin: '0 auto' }}>
          <Outlet />
        </Layout.Content>
      </Layout>
    </Layout>
  )
}

/** Маршрут только для роли admin (модератор уходит в заявки). */
export function AdminOnly({ children }: { children: React.ReactNode }) {
  const { isAdmin } = useAuth()
  return isAdmin ? children : <Navigate to="/requests" replace />
}
