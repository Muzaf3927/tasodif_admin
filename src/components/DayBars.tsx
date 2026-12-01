import { Button, Flex, Table, Typography, theme } from 'antd'
import { useId, useMemo, useState } from 'react'
import type { DayCount } from '../api/types'

const W = 640
const H = 180
const PAD = { top: 16, right: 8, bottom: 24, left: 36 }

/** Чистые деления оси: 0 и 3–4 круглых значения. */
function ticks(max: number): number[] {
  if (max <= 0) return [0, 1]
  const rough = max / 3
  const pow = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 5, 10].map((m) => m * pow).find((s) => s >= rough) ?? pow * 10
  const out: number[] = []
  for (let v = 0; v <= max + step * 0.001; v += step) out.push(v)
  if (out[out.length - 1] < max) out.push(out[out.length - 1] + step)
  return out
}

const fmtDay = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })

/**
 * Один ряд по дням: столбики ≤ 24px, скругление 4px сверху, квадратные у базовой линии,
 * зазор между столбиками, тонкая сетка, одна ось. Подсказка при наведении + табличный вид.
 */
export function DayBars({ title, data, unit }: { title: string; data: DayCount[]; unit: string }) {
  const { token } = theme.useToken()
  const [hover, setHover] = useState<number | null>(null)
  const [asTable, setAsTable] = useState(false)
  const clipId = useId()

  const { yTicks, yMax, slot, barW, peak } = useMemo(() => {
    const max = Math.max(0, ...data.map((d) => d.count))
    const t = ticks(max)
    const s = (W - PAD.left - PAD.right) / Math.max(1, data.length)
    return {
      yTicks: t,
      yMax: t[t.length - 1],
      slot: s,
      barW: Math.max(2, Math.min(24, s - 2)),
      peak: data.reduce((best, d, i) => (d.count > (data[best]?.count ?? -1) ? i : best), 0),
    }
  }, [data])

  const y = (v: number) => PAD.top + (H - PAD.top - PAD.bottom) * (1 - v / yMax)
  const total = data.reduce((s, d) => s + d.count, 0)
  const labelEvery = Math.ceil(data.length / 7)

  return (
    <div>
      <Flex justify="space-between" align="baseline" wrap>
        <Typography.Text strong>{title}</Typography.Text>
        <Flex gap={8} align="baseline">
          <Typography.Text type="secondary">Всего: {total.toLocaleString('ru-RU')}</Typography.Text>
          <Button type="link" size="small" onClick={() => setAsTable((v) => !v)}>{asTable ? 'График' : 'Таблица'}</Button>
        </Flex>
      </Flex>

      {asTable ? (
        <Table
          size="small"
          rowKey="date"
          pagination={false}
          scroll={{ y: 200 }}
          dataSource={[...data].reverse()}
          columns={[
            { title: 'Дата', render: (_, d) => fmtDay(d.date) },
            { title: unit, dataIndex: 'count', align: 'right' },
          ]}
        />
      ) : (
        <div style={{ position: 'relative' }}>
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`${title}: всего ${total}`} onMouseLeave={() => setHover(null)}>
            <defs>
              <clipPath id={clipId}><rect x={0} y={0} width={W} height={H - PAD.bottom} /></clipPath>
            </defs>
            {yTicks.map((t) => (
              <g key={t}>
                <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke={token.colorBorderSecondary} strokeWidth={1} />
                <text x={PAD.left - 6} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill={token.colorTextTertiary}>
                  {t >= 10_000 ? `${Math.round(t / 1000)}K` : t.toLocaleString('ru-RU')}
                </text>
              </g>
            ))}
            <g clipPath={`url(#${clipId})`}>
              {data.map((d, i) => {
                const x = PAD.left + slot * i + (slot - barW) / 2
                const top = y(d.count)
                const h = y(0) - top
                const r = Math.min(4, barW / 2, h)
                return h > 0 ? (
                  <path
                    key={d.date}
                    d={`M${x},${y(0)} V${top + r} Q${x},${top} ${x + r},${top} H${x + barW - r} Q${x + barW},${top} ${x + barW},${top + r} V${y(0)} Z`}
                    fill={token.colorPrimary}
                    opacity={hover === null || hover === i ? 1 : 0.45}
                  />
                ) : null
              })}
            </g>
            {data[peak]?.count > 0 && (
              <text x={PAD.left + slot * peak + slot / 2} y={y(data[peak].count) - 4} textAnchor="middle" fontSize={11} fill={token.colorTextSecondary}>
                {data[peak].count}
              </text>
            )}
            {data.map((d, i) =>
              i % labelEvery === 0 ? (
                <text key={d.date} x={PAD.left + slot * i + slot / 2} y={H - 6} textAnchor="middle" fontSize={11} fill={token.colorTextTertiary}>
                  {fmtDay(d.date)}
                </text>
              ) : null,
            )}
            {/* зоны наведения шире самих столбиков */}
            {data.map((d, i) => (
              <rect key={d.date} x={PAD.left + slot * i} y={PAD.top} width={slot} height={H - PAD.top - PAD.bottom} fill="transparent" onMouseEnter={() => setHover(i)} />
            ))}
          </svg>
          {hover !== null && data[hover] && (
            <div
              style={{
                position: 'absolute',
                left: `${((PAD.left + slot * hover + slot / 2) / W) * 100}%`,
                top: 0,
                transform: 'translateX(-50%)',
                background: token.colorBgElevated,
                boxShadow: token.boxShadowSecondary,
                borderRadius: 6,
                padding: '4px 8px',
                pointerEvents: 'none',
                whiteSpace: 'nowrap',
                fontSize: 12,
              }}
            >
              <div style={{ color: token.colorTextSecondary }}>{fmtDay(data[hover].date)}</div>
              <div style={{ color: token.colorText, fontWeight: 600 }}>{data[hover].count.toLocaleString('ru-RU')} {unit}</div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
