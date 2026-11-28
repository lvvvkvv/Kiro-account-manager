// API Key 格式类型
export type ApiKeyFormat = 'sk' | 'simple' | 'token'

// API Key 用量记录
export interface ApiKeyUsageRecord {
  timestamp: number
  model: string
  inputTokens: number
  outputTokens: number
  credits: number
  path: string
}

// API Key 类型
export interface ApiKey {
  id: string
  name: string
  key: string
  format: ApiKeyFormat // 密钥格式
  enabled: boolean
  createdAt: number
  lastUsedAt?: number
  // 额度限制
  creditsLimit?: number // Credits 上限（undefined 表示无限制）
  // 用量统计
  usage: {
    totalRequests: number
    totalCredits: number
    totalInputTokens: number
    totalOutputTokens: number
    // 按日期统计（YYYY-MM-DD -> usage）
    daily: Record<
      string,
      {
        requests: number
        credits: number
        inputTokens: number
        outputTokens: number
      }
    >
    // 按模型统计
    byModel?: Record<
      string,
      {
        requests: number
        credits: number
        inputTokens: number
        outputTokens: number
      }
    >
  }
  // 用量历史记录（最近 100 条）
  usageHistory?: ApiKeyUsageRecord[]
}

// 模型映射规则
export interface ModelMappingRule {
  id: string
  name: string // 规则名称
  enabled: boolean
  // 映射类型：replace(替换), alias(别名), loadbalance(负载均衡)
  type: 'replace' | 'alias' | 'loadbalance'
  // 源模型（用户请求的模型名，支持通配符 *）
  sourceModel: string
  // 目标模型列表（负载均衡时随机选择）
  targetModels: string[]
  // 负载均衡权重（可选，默认平均）
  weights?: number[]
  // 优先级（数字越小优先级越高）
  priority: number
  // 适用的 API Key ID 列表（空表示全局）
  apiKeyIds?: string[]
}

export interface ProxyConfig {
  enabled: boolean
  port: number
  host: string
  apiKey?: string // 保留兼容性
  apiKeys?: ApiKey[] // 多 API Key 支持
  enableMultiAccount: boolean
  selectedAccountIds: string[]
  logRequests: boolean
  logStreamEvents?: boolean
  maxConcurrent: number
  // 重试配置
  maxRetries?: number
  retryDelayMs?: number
  // 首选端点配置
  preferredEndpoint?: 'codewhisperer' | 'amazonq' | 'amazonq-cli'
  // Token 刷新提前量（秒）
  tokenRefreshBeforeExpiry?: number
  // TLS/HTTPS 配置
  tls?: TlsConfig
  // 自动启动
  autoStart?: boolean
  /** Legacy passthrough only; tool execution is always driven by the client. */
  clientDrivenToolExecution?: boolean
  // 禁用工具调用（移除 tools 参数）
  disableTools?: boolean
  // Payload 大小限制（KB），超过时截断工具结果（byte 维度）
  payloadSizeLimitKB?: number
  // Token buffer reserve 开关（默认 false = 完全跳过 trimHistoryByTokens）
  // 关闭时后端不再裁剪任何旧消息，超出 context window 由 Kiro 后端原样返回错误
  enableTokenBufferReserve?: boolean
  // Token buffer reserve（仅在 enableTokenBufferReserve=true 时生效）
  // effective limit = model.maxInputTokens - buffer
  // 默认 20K：覆盖 system + tools + current message + output + 估算偏差
  tokenBufferReserve?: number
  // 单账号模式下额度耗尽自动切换到下一个账号
  autoSwitchOnQuotaExhausted?: boolean
  // 多账号选择策略 (仅 enableMultiAccount=true 时生效)
  // - round-robin: 每次请求成功后切到下一个账号 (默认, 负载均衡)
  // - sticky: 一个账号成功就粘住, 直到失败才切换 (保留 prompt cache, 牺牲均衡)
  accountSelectionStrategy?: 'round-robin' | 'sticky'
  // 多账号轮询范围 (仅 enableMultiAccount=true 时生效)
  // - 'all': 使用所有 active 账号（默认）
  // - 'groups': 仅使用 multiAccountGroupIds 选中分组的账号；可包含特殊值 '__ungrouped__' 表示未分组账号
  multiAccountSelectionMode?: 'all' | 'groups'
  multiAccountGroupIds?: string[]
  // 模型映射规则
  modelMappings?: ModelMappingRule[]

  // ============ 安全 / 限流 / 可观测（v1.8 新增） ============
  /** 入站请求体最大字节数（默认 10MB）。超过返回 413 */
  maxRequestBodyBytes?: number
  /** 允许访问的客户端 IP 列表（CIDR 或单 IP）；空数组或未设 = 不限制 */
  allowedIPs?: string[]
  /** 拒绝访问的客户端 IP 列表（CIDR 或单 IP）；优先级高于 allowedIPs */
  deniedIPs?: string[]
  /** 当绑定 host 是 0.0.0.0/外网接口时，是否允许无 API Key 启动（默认 false 拒绝） */
  allowExternalWithoutApiKey?: boolean
  /** 按 API Key（或匿名时按 IP）的请求频率限制：每分钟最大请求数。0=不限制 */
  rateLimitPerKeyPerMinute?: number
  /** 客户端会话粘性：true 时同一 session hint 总路由到同一账号子集 */
  sessionAffinityEnabled?: boolean
  /** keep-alive 连接空闲超时（毫秒），默认 65s */
  keepAliveTimeoutMs?: number
  /** request headers 接收超时（毫秒），默认 60s */
  headersTimeoutMs?: number
  /** recentRequests 保留条数（默认 100，最多 10000） */
  recentRequestsLimit?: number
  /** 是否暴露 /metrics（Prometheus 文本格式） */
  enableMetrics?: boolean
  /**
   * P2-21 API Key 与账号的精细绑定：apiKey id → 允许使用的账号 ID 数组（白名单）
   * 未配置或空数组 = 该 API Key 可使用所有账号；
   */
  apiKeyAccountBindings?: Record<string, string[]>
  /** Legacy passthrough only; account selection reads apiKeyAccountBindings. */
  apiKeyGroupBindings?: Record<string, string[]>
  /** HTTP + HTTPS 双端口：启用 TLS 时，仍同时监听 HTTP 端口在 fallbackPort */
  fallbackPort?: number
  /** 启用审计日志（管理 API 操作、config 变更） */
  enableAuditLog?: boolean

  // ============ Agent 模式 + Steering（v1.7.5 新增） ============
  /** Agent 模式：vibe（对话优先）或 spec（计划优先）。默认 vibe */
  agentMode?: 'vibe' | 'spec'
  /** 工作区路径：用于读取 .kiro/steering/*.md 规则文件注入到 system prompt */
  workspacePath?: string
}

export interface TlsConfig {
  enabled: boolean
  certPath?: string // 证书文件路径
  keyPath?: string // 私钥文件路径
  // 或直接提供 PEM 内容
  cert?: string
  key?: string
}

/** Totals exposed to the UI; per-account Map indexes stay in the main process type. */
export interface ProxyUsageStats {
  totalRequests: number
  successRequests: number
  failedRequests: number
  totalTokens: number
  totalCredits: number // 累计总 credits（所有请求）
  inputTokens: number
  outputTokens: number
  cacheReadTokens: number
  cacheWriteTokens: number
  reasoningTokens: number
  startTime: number
}

export interface ProxySessionStats {
  totalRequests: number
  successRequests: number
  failedRequests: number
  startTime: number
}

export interface ProxyStatusResult {
  running: boolean
  config: ProxyConfig | null
  stats: ProxyUsageStats | null
  sessionStats: ProxySessionStats | null
  pool?: { total: number; available: number }
}

export interface ProxyModel {
  id: string
  name: string
  description: string
  inputTypes?: string[]
  maxInputTokens?: number | null
  maxOutputTokens?: number | null
  rateMultiplier?: number
  rateUnit?: string
  supportsThinking?: boolean
  thinkingEfforts?: string[]
  thinkingSchemaPath?: 'reasoning' | 'output_config'
  supportsPromptCaching?: boolean
  modelProvider?: string
}

/** A fresh object and selection array for each server or UI state. */
export function createProxyConfig(config: Partial<ProxyConfig> = {}): ProxyConfig {
  return {
    enabled: false,
    port: 5580,
    host: '127.0.0.1',
    enableMultiAccount: true,
    selectedAccountIds: [],
    logRequests: true,
    maxConcurrent: 10,
    maxRetries: 3,
    retryDelayMs: 1000,
    tokenRefreshBeforeExpiry: 300,
    autoStart: false,
    clientDrivenToolExecution: true,
    ...config
  }
}
