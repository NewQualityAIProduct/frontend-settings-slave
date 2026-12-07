export const USER_ROLES = ['admin', 'member', 'sub_account'] as const
export type UserRole = (typeof USER_ROLES)[number]


export const REQUIREMENT_STATUSES = ['draft', 'active', 'deprecated'] as const
export type RequirementStatus = (typeof REQUIREMENT_STATUSES)[number]

export interface User {
  id: string
  username: string
  email?: string
  displayName: string
  role: UserRole
  parentId?: string | null
  enabled?: boolean
  createdAt?: string
}

export interface Group {
  id: string
  name: string
  description?: string
  ownerId?: string
  ownerName?: string
  requirementCount?: number
  createdAt?: string
  updatedAt?: string
}

export interface Requirement {
  id: string
  groupId: string
  key?: string
  title: string
  content: string
  status: RequirementStatus
  mentionedIds: string[]
  createdBy?: string
  createdByName?: string
  createdAt?: string
  updatedAt?: string
}

export interface LineageNode {
  id: string
  title: string
  key?: string
  groupId?: string
  status?: RequirementStatus | string
}

export interface LineageEdge {
  source: string
  target: string
}

export interface LineageGraph {
  nodes: LineageNode[]
  edges: LineageEdge[]
}

export interface McpServerConfig {
  id: string
  name: string
  url: string
  enabled: boolean
  apiKey?: string
  description?: string
}

export interface McpTool {
  name: string
  description?: string
  inputSchema?: Record<string, unknown>
}

export interface McpInvokeResult {
  ok: boolean
  tool: string
  content?: unknown
  error?: string
}

export interface PageResult<T> {
  items: T[]
  total?: number
}
