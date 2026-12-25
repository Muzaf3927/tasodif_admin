import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App as AntApp, ConfigProvider } from 'antd'
import ruRU from 'antd/locale/ru_RU'
import dayjs from 'dayjs'
import 'dayjs/locale/ru'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { lazy, Suspense } from 'react'
import { Flex, Spin } from 'antd'
import { Navigate, RouterProvider, createBrowserRouter } from 'react-router'
import { AuthProvider, useAuth } from './auth/AuthContext'
import { AdminOnly, AppLayout } from './layout/AppLayout'
import { LoginPage } from './pages/LoginPage'
import { ThemeModeProvider, themeConfig, useThemeMode } from './theme'
import './index.css'

dayjs.locale('ru')

// Страницы грузятся по требованию — первый экран открывается быстрее
const AdminsPage = lazy(() => import('./pages/AdminsPage').then((m) => ({ default: m.AdminsPage })))
const ChatPage = lazy(() => import('./pages/ChatPage').then((m) => ({ default: m.ChatPage })))
const CommentsPage = lazy(() => import('./pages/CommentsPage').then((m) => ({ default: m.CommentsPage })))
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })))
const TestUsersPage = lazy(() => import('./pages/TestUsersPage').then((m) => ({ default: m.TestUsersPage })))
const FakeUsersPage = lazy(() => import('./pages/FakeUsersPage').then((m) => ({ default: m.FakeUsersPage })))
const DictionariesPage = lazy(() => import('./pages/DictionariesPage').then((m) => ({ default: m.DictionariesPage })))
const PublicationsPage = lazy(() => import('./pages/PublicationsPage').then((m) => ({ default: m.PublicationsPage })))
const ReportsPage = lazy(() => import('./pages/ReportsPage').then((m) => ({ default: m.ReportsPage })))
const RequestsPage = lazy(() => import('./pages/RequestsPage').then((m) => ({ default: m.RequestsPage })))
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })))
const UserPage = lazy(() => import('./pages/UserPage').then((m) => ({ default: m.UserPage })))
const UsersPage = lazy(() => import('./pages/UsersPage').then((m) => ({ default: m.UsersPage })))

const page = (node: React.ReactNode) => (
  <Suspense fallback={<Flex justify="center" style={{ padding: 48 }}><Spin /></Flex>}>{node}</Suspense>
)

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: true, staleTime: 10_000 } },
})

/** Модератор начинает с заявок, админ — со статистики. */
function Home() {
  const { isAdmin } = useAuth()
  return isAdmin ? <DashboardPage /> : <Navigate to="/requests" replace />
}

const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: page(<Home />) },
      { path: 'requests', element: page(<RequestsPage />) },
      { path: 'reports', element: page(<ReportsPage />) },
      { path: 'publications', element: page(<PublicationsPage />) },
      { path: 'comments', element: page(<CommentsPage />) },
      { path: 'chats/:id', element: page(<ChatPage />) },
      { path: 'users', element: page(<UsersPage />) },
      { path: 'users/:id', element: page(<UserPage />) },
      { path: 'fake-users', element: page(<AdminOnly><FakeUsersPage /></AdminOnly>) },
      { path: 'test-users', element: page(<AdminOnly><TestUsersPage /></AdminOnly>) },
      { path: 'dictionaries', element: page(<AdminOnly><DictionariesPage /></AdminOnly>) },
      { path: 'settings', element: page(<AdminOnly><SettingsPage /></AdminOnly>) },
      { path: 'admins', element: page(<AdminOnly><AdminsPage /></AdminOnly>) },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])

function Root() {
  const { mode } = useThemeMode()
  return (
    <ConfigProvider locale={ruRU} theme={themeConfig(mode)}>
      <AntApp>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <RouterProvider router={router} />
          </AuthProvider>
        </QueryClientProvider>
      </AntApp>
    </ConfigProvider>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeModeProvider>
      <Root />
    </ThemeModeProvider>
  </StrictMode>,
)
