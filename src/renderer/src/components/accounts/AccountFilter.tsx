import { useShallow } from 'zustand/react/shallow'
import { useMemo, useState } from 'react'
import { Button } from '../ui'
import { useAccountsStore } from '@/store/accounts'
import { useTranslation } from '@/hooks/useTranslation'
import type {
  AccountFilter as FilterType,
  SubscriptionType,
  AccountStatus,
  IdpType
} from '@/types/account'
import { cn } from '@/lib/utils'
import { hasActiveAccountFilters, toRgba } from './_helpers'

const SubscriptionOptions: {
  value: SubscriptionType
  label: string
  color: string
  activeColor: string
}[] = [
  {
    value: 'Free',
    label: 'KIRO FREE',
    color: 'text-gray-500 border-gray-300',
    activeColor: 'bg-gray-500 text-white border-gray-500'
  },
  {
    value: 'Pro',
    label: 'KIRO PRO',
    color: 'text-blue-500 border-blue-300',
    activeColor: 'bg-blue-500 text-white border-blue-500'
  },
  {
    value: 'Pro_Plus',
    label: 'KIRO PRO+',
    color: 'text-purple-500 border-purple-300',
    activeColor: 'bg-purple-500 text-white border-purple-500'
  },
  {
    value: 'Enterprise',
    label: 'KIRO POWER',
    color: 'text-amber-500 border-amber-300',
    activeColor: 'bg-amber-500 text-white border-amber-500'
  }
]

const StatusOptionsZh: { value: AccountStatus; label: string }[] = [
  { value: 'active', label: '正常' },
  { value: 'expired', label: '已过期' },
  { value: 'error', label: '错误' },
  { value: 'unknown', label: '未知' }
]

const StatusOptionsEn: { value: AccountStatus; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'expired', label: 'Expired' },
  { value: 'error', label: 'Error' },
  { value: 'unknown', label: 'Unknown' }
]

const IdpOptions: { value: IdpType; label: string }[] = [
  { value: 'Google', label: 'Google' },
  { value: 'Github', label: 'GitHub' },
  { value: 'BuilderId', label: 'BuilderId' },
  { value: 'Enterprise', label: 'Enterprise' },
  { value: 'AWSIdC', label: 'AWSIdC' }
]

// 域名筛选默认展示的最大数量，超出部分折叠
const DOMAIN_DISPLAY_LIMIT = 16

export function AccountFilterPanel(): React.ReactNode {
  const { filter, setFilter, clearFilter, tags, accounts, getStats } = useAccountsStore(
    useShallow((state) => ({
      filter: state.filter,
      setFilter: state.setFilter,
      clearFilter: state.clearFilter,
      tags: state.tags,
      accounts: state.accounts,
      getStats: state.getStats
    }))
  )
  const { actualLanguage } = useTranslation()
  const isEn = actualLanguage === 'en'
  const StatusOptions = isEn ? StatusOptionsEn : StatusOptionsZh
  const [showAllDomains, setShowAllDomains] = useState(false)

  const stats = getStats()

  // 从现有账号中提取邮箱域名后缀及数量，按数量降序
  const domainCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const account of accounts.values()) {
      const atIndex = account.email.lastIndexOf('@')
      if (atIndex < 0) continue
      const domain = account.email.slice(atIndex + 1).toLowerCase()
      if (!domain) continue
      counts.set(domain, (counts.get(domain) ?? 0) + 1)
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  }, [accounts])

  // 折叠时也要保证已选中的域名可见
  const visibleDomains = useMemo(() => {
    if (showAllDomains || domainCounts.length <= DOMAIN_DISPLAY_LIMIT) return domainCounts
    const top = domainCounts.slice(0, DOMAIN_DISPLAY_LIMIT)
    const selected = new Set(filter.emailDomains ?? [])
    for (const entry of domainCounts.slice(DOMAIN_DISPLAY_LIMIT)) {
      if (selected.has(entry[0])) top.push(entry)
    }
    return top
  }, [domainCounts, showAllDomains, filter.emailDomains])

  const hasActiveFilters = hasActiveAccountFilters(filter)

  const toggleArrayFilter = <
    K extends 'subscriptionTypes' | 'statuses' | 'idps' | 'tagIds' | 'emailDomains'
  >(
    key: K,
    value: NonNullable<FilterType[K]>[number]
  ): void => {
    const current: readonly string[] = filter[key] ?? []
    const newValue = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value]

    setFilter({
      ...filter,
      [key]: newValue.length > 0 ? newValue : undefined
    })
  }

  const setRangeFilter = (
    minKey: 'usageMin' | 'daysRemainingMin',
    maxKey: 'usageMax' | 'daysRemainingMax',
    min: number | undefined,
    max: number | undefined
  ): void => {
    setFilter({
      ...filter,
      [minKey]: min,
      [maxKey]: max
    })
  }

  return (
    <div className="p-3 space-y-2">
      {/* 清除筛选按钮 */}
      {hasActiveFilters && (
        <div className="flex justify-end">
          <Button
            variant="ghost"
            size="sm"
            className="h-control-sm text-body px-3"
            onClick={() => clearFilter()}
          >
            {isEn ? 'Clear' : '清除筛选'}
          </Button>
        </div>
      )}
      {filter.risk && (
        <div className="flex items-center gap-2 text-caption">
          <span>
            {isEn ? 'Home alert:' : '首页告警：'}
            {filter.risk === 'banned'
              ? isEn
                ? 'Banned'
                : '已封禁'
              : filter.risk === 'expiring'
                ? isEn
                  ? 'Expiring soon'
                  : '即将到期'
                : isEn
                  ? 'Quota ≥90%'
                  : '额度告急 ≥90%'}
          </span>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setFilter({ ...filter, risk: undefined })}
          >
            {isEn ? 'Remove' : '移除'}
          </Button>
        </div>
      )}
      {/* 第一行：订阅类型 + 状态 + 身份提供商 */}
      <div className="flex flex-wrap items-start gap-x-6 gap-y-2">
        {/* 订阅类型 */}
        <div className="flex items-center gap-2">
          <span className="text-caption text-muted-foreground shrink-0">
            {isEn ? 'Plan:' : '订阅:'}
          </span>
          <div className="flex flex-wrap gap-1">
            {SubscriptionOptions.map((option) => {
              const isActive = filter.subscriptionTypes?.includes(option.value)
              const count = stats.bySubscription[option.value]
              return (
                <button
                  key={option.value}
                  className={cn(
                    'min-h-7 px-2.5 text-caption rounded-control border transition-colors',
                    isActive ? option.activeColor : `hover:bg-muted/50 ${option.color}`
                  )}
                  onClick={() => toggleArrayFilter('subscriptionTypes', option.value)}
                >
                  {option.label}({count})
                </button>
              )
            })}
          </div>
        </div>

        {/* 状态 */}
        <div className="flex items-center gap-2">
          <span className="text-caption text-muted-foreground shrink-0">
            {isEn ? 'Status:' : '状态:'}
          </span>
          <div className="flex flex-wrap gap-1">
            {StatusOptions.map((option) => {
              const isActive = filter.statuses?.includes(option.value)
              const count = stats.byStatus[option.value]
              return (
                <button
                  key={option.value}
                  className={cn(
                    'min-h-7 px-2.5 text-caption rounded-control border transition-colors',
                    isActive ? 'bg-muted text-foreground border-border-strong' : 'hover:bg-muted'
                  )}
                  onClick={() => toggleArrayFilter('statuses', option.value)}
                >
                  {option.label}({count})
                </button>
              )
            })}
            {/* 封禁筛选 */}
            <button
              className={cn(
                'min-h-7 px-2.5 text-caption rounded-control border transition-colors',
                filter.bannedOnly
                  ? 'bg-red-500 text-white border-red-500'
                  : 'hover:bg-muted text-red-500 border-red-200'
              )}
              onClick={() => setFilter({ ...filter, bannedOnly: !filter.bannedOnly })}
            >
              {isEn ? 'Banned' : '已封禁'}({stats.bannedCount})
            </button>
          </div>
        </div>

        {/* 身份提供商 */}
        <div className="flex items-center gap-2">
          <span className="text-caption text-muted-foreground shrink-0">IDP:</span>
          <div className="flex flex-wrap gap-1">
            {IdpOptions.map((option) => {
              const isActive = filter.idps?.includes(option.value)
              const count = stats.byIdp[option.value]
              return (
                <button
                  key={option.value}
                  className={cn(
                    'min-h-7 px-2.5 text-caption rounded-control border transition-colors',
                    isActive ? 'bg-muted text-foreground border-border-strong' : 'hover:bg-muted'
                  )}
                  onClick={() => toggleArrayFilter('idps', option.value)}
                >
                  {option.label}({count})
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* 第二行：标签 + 范围筛选（分组改用顶部 Tab 互斥切换，不再多选筛选） */}
      <div className="flex flex-wrap items-start gap-x-6 gap-y-2 mt-2">
        {/* 标签 */}
        {tags.size > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-caption text-muted-foreground shrink-0">
              {isEn ? 'Tags:' : '标签:'}
            </span>
            <div className="flex flex-wrap gap-1">
              {Array.from(tags.values()).map((tag) => {
                const isActive = filter.tagIds?.includes(tag.id)
                return (
                  <button
                    key={tag.id}
                    className={cn(
                      'min-h-7 px-2.5 text-caption rounded-control border transition-colors',
                      isActive ? 'text-white border-transparent' : 'hover:bg-muted'
                    )}
                    style={isActive ? { backgroundColor: toRgba(tag.color) } : undefined}
                    onClick={() => toggleArrayFilter('tagIds', tag.id)}
                  >
                    {tag.name}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* 使用量范围 */}
        <div className="flex items-center gap-1">
          <span className="text-caption text-muted-foreground">{isEn ? 'Usage:' : '使用量:'}</span>
          <input
            type="number"
            min="0"
            max="100"
            placeholder="min"
            className="w-16 h-control px-2.5 text-body rounded-control border border-input bg-card focus:outline-none focus:border-ring focus:ring-[3px] focus:ring-ring/20 min-w-0"
            value={filter.usageMin ?? ''}
            onChange={(e) =>
              setRangeFilter(
                'usageMin',
                'usageMax',
                e.target.value ? Number(e.target.value) / 100 : undefined,
                filter.usageMax
              )
            }
          />
          <span className="text-muted-foreground text-caption">-</span>
          <input
            type="number"
            min="0"
            max="100"
            placeholder="max"
            className="w-16 h-control px-2.5 text-body rounded-control border border-input bg-card focus:outline-none focus:border-ring focus:ring-[3px] focus:ring-ring/20 min-w-0"
            value={filter.usageMax !== undefined ? filter.usageMax * 100 : ''}
            onChange={(e) =>
              setRangeFilter(
                'usageMin',
                'usageMax',
                filter.usageMin,
                e.target.value ? Number(e.target.value) / 100 : undefined
              )
            }
          />
          <span className="text-caption text-muted-foreground">%</span>
        </div>

        {/* 剩余天数范围 */}
        <div className="flex items-center gap-1">
          <span className="text-caption text-muted-foreground">{isEn ? 'Days:' : '剩余:'}</span>
          <input
            type="number"
            min="0"
            placeholder="min"
            className="w-16 h-control px-2.5 text-body rounded-control border border-input bg-card focus:outline-none focus:border-ring focus:ring-[3px] focus:ring-ring/20 min-w-0"
            value={filter.daysRemainingMin ?? ''}
            onChange={(e) =>
              setRangeFilter(
                'daysRemainingMin',
                'daysRemainingMax',
                e.target.value ? Number(e.target.value) : undefined,
                filter.daysRemainingMax
              )
            }
          />
          <span className="text-muted-foreground text-caption">-</span>
          <input
            type="number"
            min="0"
            placeholder="max"
            className="w-16 h-control px-2.5 text-body rounded-control border border-input bg-card focus:outline-none focus:border-ring focus:ring-[3px] focus:ring-ring/20 min-w-0"
            value={filter.daysRemainingMax ?? ''}
            onChange={(e) =>
              setRangeFilter(
                'daysRemainingMin',
                'daysRemainingMax',
                filter.daysRemainingMin,
                e.target.value ? Number(e.target.value) : undefined
              )
            }
          />
          <span className="text-caption text-muted-foreground">{isEn ? 'd' : '天'}</span>
        </div>
      </div>

      {/* 第三行：邮箱域名后缀 */}
      {domainCounts.length > 0 && (
        <div className="flex items-start gap-2 mt-2">
          <span className="text-caption text-muted-foreground shrink-0 mt-0.5">
            {isEn ? 'Domain:' : '域名:'}
          </span>
          <div className="flex flex-wrap gap-1">
            {visibleDomains.map(([domain, count]) => {
              const isActive = filter.emailDomains?.includes(domain)
              return (
                <button
                  key={domain}
                  className={cn(
                    'min-h-7 px-2.5 text-caption rounded-control border transition-colors',
                    isActive ? 'bg-muted text-foreground border-border-strong' : 'hover:bg-muted'
                  )}
                  onClick={() => toggleArrayFilter('emailDomains', domain)}
                >
                  @{domain}({count})
                </button>
              )
            })}
            {domainCounts.length > DOMAIN_DISPLAY_LIMIT && (
              <button
                className="min-h-7 px-2.5 text-caption rounded-control border hover:bg-muted text-muted-foreground transition-colors"
                onClick={() => setShowAllDomains(!showAllDomains)}
              >
                {showAllDomains
                  ? isEn
                    ? 'Less'
                    : '收起'
                  : `+${domainCounts.length - DOMAIN_DISPLAY_LIMIT}`}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
