import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { invokeMcpTool, listMcpTools } from '../api/mcp.ts'
import type { McpInvokeResult, McpTool } from '../types/models.ts'
import { Button } from './ui/button.tsx'
import { Dialog } from './ui/dialog.tsx'
import { Label } from './ui/label.tsx'
import { Select } from './ui/select.tsx'
import { Textarea } from './ui/textarea.tsx'

interface McpResultDialogProps {
  open: boolean
  onClose: () => void
  requirementId?: string
  groupId?: string
}

export function McpResultDialog({ open, onClose, requirementId, groupId }: McpResultDialogProps) {
  const { t } = useTranslation()
  const [tools, setTools] = useState<McpTool[]>([])
  const [tool, setTool] = useState('')
  const [args, setArgs] = useState('{}')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<McpInvokeResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) {
      return
    }
    let cancelled = false
    void listMcpTools()
      .then((items) => {
        if (cancelled) {
          return
        }
        setTools(items)
        setTool((current) => current || items[0]?.name || '')
        setResult(null)
        setError(null)
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : t('common.error'))
        }
      })
    return () => {
      cancelled = true
    }
  }, [open, t])

  const run = async () => {
    setLoading(true)
    setError(null)
    try {
      let parsed: Record<string, unknown> = {}
      if (args.trim()) {
        parsed = JSON.parse(args) as Record<string, unknown>
      }
      const next = await invokeMcpTool({
        tool,
        arguments: parsed,
        requirementId,
        groupId,
      })
      setResult(next)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('common.error'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onClose={onClose} title={t('mcp.title')} className="max-w-2xl">
      <div className="space-y-3">
        <div className="grid gap-2">
          <Label htmlFor="mcp-tool">{t('mcp.pickTool')}</Label>
          <Select id="mcp-tool" value={tool} onChange={(event) => setTool(event.target.value)}>
            {tools.length === 0 ? <option value="">{t('mcp.noTools')}</option> : null}
            {tools.map((item) => (
              <option key={item.name} value={item.name}>
                {item.name}
                {item.description ? ` — ${item.description}` : ''}
              </option>
            ))}
          </Select>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="mcp-args">{t('mcp.arguments')}</Label>
          <Textarea
            id="mcp-args"
            value={args}
            onChange={(event) => setArgs(event.target.value)}
            className="min-h-28 font-mono"
          />
        </div>
        {error ? <p className="text-sm text-rose-700">{error}</p> : null}
        {result ? (
          <pre className="max-h-64 overflow-auto rounded-md bg-ink-950 p-3 text-xs leading-relaxed text-vermilion-100">
            {JSON.stringify(result, null, 2)}
          </pre>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            {t('common.close')}
          </Button>
          <Button onClick={() => void run()} disabled={!tool || loading}>
            {loading ? t('mcp.running') : t('mcp.run')}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
