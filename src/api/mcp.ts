import { SPECFLOW_API_URL } from '../lib/env.ts'
import type { McpTool, McpInvokeResult } from '../types/models.ts'
import { request } from './http.ts'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function str(value: unknown, fallback = ''): string {
  return value === undefined || value === null ? fallback : String(value)
}

export async function listMcpTools(): Promise<McpTool[]> {
  const payload = await request<unknown>(SPECFLOW_API_URL, '/api/mcp/settings')
  const record = isRecord(payload) ? payload : {}
  const serversRaw = Array.isArray(record.mcpServers)
    ? record.mcpServers
    : Array.isArray(record.servers)
      ? record.servers
      : []
  return serversRaw.map((item) => {
    const server = isRecord(item) ? item : {}
    return {
      name: str(server.name ?? server.tool),
      description: server.url
        ? `${str(server.url)}${server.transport ? ` (${str(server.transport)})` : ''}`
        : undefined,
    }
  })
}

export async function invokeMcpTool(input: {
  tool: string
  arguments?: Record<string, unknown>
  requirementId?: string
  groupId?: string
}): Promise<McpInvokeResult> {
  const payload = await request<unknown>(SPECFLOW_API_URL, '/api/mcp/trigger', {
    method: 'POST',
    body: {
      tool: input.tool,
      arguments: input.arguments,
      requirementId: input.requirementId,
      groupId: input.groupId,
    },
  })
  const record = isRecord(payload) ? payload : {}
  const trigger = isRecord(record.trigger) ? record.trigger : {}
  const results = Array.isArray(record.results) ? record.results : []
  const firstError = results
    .map((item) => (isRecord(item) ? item.error : undefined))
    .find((value) => typeof value === 'string' && value.trim())
  const firstContent = results
    .map((item) => (isRecord(item) ? (item.content ?? item.result ?? item.data) : undefined))
    .find((value) => value !== undefined && value !== null)
  return {
    ok: trigger.ok !== false && record.ok !== false && record.success !== false,
    tool: str(trigger.tool ?? record.tool ?? input.tool),
    content: firstContent ?? record.content ?? record.result ?? payload,
    error: trigger.reason
      ? str(trigger.reason)
      : firstError
        ? str(firstError)
        : record.error
          ? str(record.error)
          : record.message
            ? str(record.message)
            : undefined,
  }
}
