// K-Proxy 类型定义

/**
 * K-Proxy 配置
 */
export interface KProxyConfig {
  enabled: boolean
  port: number
  host: string
  // MITM 白名单域名
  mitmDomains: string[]
  // 当前使用的设备 ID
  deviceId?: string
  // 是否自动启动
  autoStart: boolean
  // 日志记录
  logRequests: boolean
}

/**
 * K-Proxy 统计信息
 */
export interface KProxyStats {
  totalRequests: number
  mitmRequests: number
  bypassRequests: number
  modifiedRequests: number
  startTime: number
  lastRequestTime: number
}
