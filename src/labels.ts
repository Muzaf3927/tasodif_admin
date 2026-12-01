/** Русские подписи для значений из API. */

export const SECTION: Record<string, string> = {
  dating: 'Знакомства',
  family: 'Семья',
  who: 'Кто он?',
  search: 'Ищу тебя',
}

export const PUB_TYPE: Record<string, string> = {
  dating_profile: 'Анкета «Знакомства»',
  family_profile: 'Анкета «Семья»',
  post: 'Пост',
  comment: 'Комментарий',
  chat: 'Чат',
}

/** тип публикации → сегмент URL в Admin API */
export const PUB_URL: Record<string, 'dating' | 'family' | 'post'> = {
  dating_profile: 'dating',
  family_profile: 'family',
  post: 'post',
}

export const STATUS: Record<string, { text: string; color: string }> = {
  draft: { text: 'На проверке', color: 'gold' },
  rejected: { text: 'Отклонено', color: 'red' },
  published: { text: 'Опубликовано', color: 'green' },
  hidden: { text: 'Скрыто', color: 'default' },
  deleted: { text: 'Удалено', color: 'volcano' },
}

export const REQUEST_TYPE: Record<string, string> = {
  publish: 'На публикацию',
  hide: 'На скрытие',
  unhide: 'На показ',
  delete: 'На удаление',
}

export const REQUEST_STATUS: Record<string, { text: string; color: string }> = {
  pending: { text: 'В обработке', color: 'gold' },
  approved: { text: 'Одобрено', color: 'green' },
  rejected: { text: 'Отклонено', color: 'red' },
  cancelled: { text: 'Отменено', color: 'default' },
  resolved: { text: 'Меры приняты', color: 'green' },
}

export const REPORT_REASON: Record<string, string> = {
  fake: 'Фейк',
  inappropriate: 'Неприличный контент',
  scam: 'Мошенничество',
  insult: 'Оскорбления',
  its_me: '«Это я, удалите»',
  other: 'Другое',
}

export const GOAL: Record<string, string> = {
  friendship: 'Дружба',
  communication: 'Общение',
  relationship: 'Отношения',
}

export const MARITAL: Record<string, string> = {
  never_married: 'Никогда не был(а) в браке',
  divorced: 'Разведён(а)',
  widowed: 'Вдовец / вдова',
}

export const CHILDREN: Record<string, string> = {
  none: 'Нет',
  with_me: 'Есть, живут со мной',
  separately: 'Есть, живут отдельно',
}

export const RELIGIOSITY: Record<string, string> = {
  observant: 'Соблюдаю',
  partially: 'Частично',
  not_observant: 'Не соблюдаю',
}

export const EDUCATION: Record<string, string> = {
  secondary: 'Среднее',
  vocational: 'Среднее специальное',
  higher: 'Высшее',
}

export const CHAT_STATUS: Record<string, string> = {
  pending: 'Запрос',
  active: 'Активен',
  declined: 'Отклонён',
  closed: 'Доступ закрыт',
}

export const ROLE: Record<string, string> = { admin: 'Администратор', moderator: 'Модератор' }

export const options = (map: Record<string, string>) => Object.entries(map).map(([value, label]) => ({ value, label }))

export const fmtDate = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'
