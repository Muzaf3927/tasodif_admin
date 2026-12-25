import { App } from 'antd'
import { ApiError } from './api/client'

/** Показ ошибок API тостом. */
export function useNotify() {
  const { message } = App.useApp()
  return {
    ok: (text: string) => message.success(text),
    // Ошибки проверки — все сразу, по полям («Поле о себе обязательно.», …), а не только первая.
    error: (e: unknown) => {
      if (!(e instanceof ApiError)) return message.error('Что-то пошло не так')
      const fields = [...new Set(Object.values(e.errors).flat())]
      return message.error(fields.length ? fields.join(' ') : e.message, fields.length > 1 ? 6 : 3)
    },
  }
}
