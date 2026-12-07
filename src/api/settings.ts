import { SPECFLOW_API_URL } from '../lib/env.ts'
import type { McpServerConfig } from '../types/models.ts'
import { request } from './http.ts'

/**
 * MCP 配置的权威数据源是 specflow 后端（4613）的用户级设置：
 * GET  /api/mcp/settings → { source, mcpEnabled, mcpServers }
 * PUT  /api/mcp/settings → { mcpEnabled?, servers? }（servers 全量替换）
 * 后端存储形状：{ name, url, transport?, headers?, enabled? }
 */

function normalizeServer(raw: unknown): McpServerConfig {
  const record = (raw ?? {}) as Record<string, unknown>
  const headers =
    record.headers && typeof record.headers === 'object'
      ? (record.headers as Record<string, unknown>)
      : {}
  const authHeader = typeof headers.Authorization === 'string' ? headers.Authorization : ''
  return {
    id: String(record.name ?? record.id ?? ''),
    name: String(record.name ?? record.title ?? ''),
    url: String(record.url ?? record.endpoint ?? ''),
    enabled: record.enabled !== false,
    apiKey: authHeader ? authHeader.replace(/^Bearer\s+/i, '') : undefined,
    description: record.description ? String(record.description) : undefined,
  }
}

function toBackendServer(server: McpServerConfig): {
  name: string
  url: string
  headers?: Record<string, string>
  enabled: boolean
} {
  return {
    name: server.name || server.url,
    url: server.url,
    headers: server.apiKey ? { Authorization: `Bearer ${server.apiKey}` } : undefined,
    enabled: server.enabled !== false,
  }
}

async function fetchSettings(): Promise<{ mcpEnabled: boolean; servers: McpServerConfig[] }> {
  const payload = await request<unknown>(SPECFLOW_API_URL, '/api/mcp/settings')
  const record = (payload ?? {}) as Record<string, unknown>
  const servers = Array.isArray(record.mcpServers) ? record.mcpServers : []
  return {
    mcpEnabled: record.mcpEnabled === true,
    servers: servers.map(normalizeServer),
  }
}

export async function listMcpServers(): Promise<McpServerConfig[]> {
  const { servers } = await fetchSettings()
  return servers
}

export async function saveMcpServers(servers: McpServerConfig[]): Promise<McpServerConfig[]> {
  const current = await fetchSettings()
  const payload = await request<unknown>(SPECFLOW_API_URL, '/api/mcp/settings', {
    method: 'PUT',
    body: {
      mcpEnabled: current.mcpEnabled || servers.length > 0,
      servers: servers.map(toBackendServer),
    },
  })
  const record = (payload ?? {}) as Record<string, unknown>
  const saved = Array.isArray(record.mcpServers) ? record.mcpServers : []
  return saved.map(normalizeServer)
}

export async function upsertMcpServer(
  server: Partial<McpServerConfig> & { name: string; url: string },
): Promise<McpServerConfig> {
  const current = await fetchSettings()
  const merged: McpServerConfig[] = [...current.servers]
  const key = server.name || server.url
  const index = merged.findIndex((item) => item.id === key || item.name === key)
  const next: McpServerConfig = {
    id: key,
    name: server.name,
    url: server.url,
    enabled: server.enabled !== false,
    apiKey: server.apiKey,
    description: server.description,
  }
  if (index >= 0) {
    merged[index] = next
  } else {
    merged.push(next)
  }
  await saveMcpServers(merged)
  return next
}

export async function deleteMcpServer(id: string): Promise<void> {
  const current = await fetchSettings()
  const remaining = current.servers.filter((item) => item.id !== id)
  await saveMcpServers(remaining)
}
