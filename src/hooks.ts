import { App } from 'antd'
import { ApiError } from './api/client'

/** Показ ошибок API тостом. */
export function useNotify() {
  const { message } = App.useApp()
  return {
    ok: (text: string) => message.success(text),
    error: (e: unknown) => message.error(e instanceof ApiError ? e.message : 'Что-то пошло не так'),
  }
}
