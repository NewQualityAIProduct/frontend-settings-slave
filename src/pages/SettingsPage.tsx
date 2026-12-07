import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { deleteMcpServer, listMcpServers, saveMcpServers, upsertMcpServer } from '../api/settings.ts'
import { McpResultDialog } from '../components/McpResultDialog.tsx'
import { setLanguage } from '../i18n/index.ts'
import { Badge } from '../components/ui/badge.tsx'
import { Button } from '../components/ui/button.tsx'
import { Input } from '../components/ui/input.tsx'
import { Label } from '../components/ui/label.tsx'
import type { McpServerConfig } from '../types/models.ts'

function emptyServer(): McpServerConfig {
  return {
    id: `tmp-${crypto.randomUUID()}`,
    name: '',
    url: '',
    enabled: true,
  }
}

export function SettingsPage() {
  const { t, i18n } = useTranslation()
  const [servers, setServers] = useState<McpServerConfig[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [mcpOpen, setMcpOpen] = useState(false)

  useEffect(() => {
    let active = true
    void listMcpServers()
      .then((items) => { if (active) setServers(items) })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : i18n.t('common.error'))
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [i18n])

  const updateAt = (index: number, patch: Partial<McpServerConfig>) => {
    setServers((current) => current.map((item, i) => (i === index ? { ...item, ...patch } : item)))
  }

  const persist = async () => {
    setSaving(true)
    setError(null)
    try {
      try {
        const saved = await saveMcpServers(servers)
        if (saved.length) {
          setServers(saved)
        }
      } catch {
        for (const server of servers) {
          await upsertMcpServer(server)
        }
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('common.error'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="mb-6">
        <h1 className="font-display text-[26px] leading-tight font-semibold">{t('settings.title')}</h1>
        <p className="mt-1 text-sm text-ink-500">{t('settings.subtitle')}</p>
      </div>

      <section className="mb-8 max-w-md rounded-lg border border-ink-200 bg-paper-white p-5">
        <h2 className="mb-3 font-mono text-[11px] font-medium tracking-[0.2em] text-ink-400 uppercase">{t('settings.language')}</h2>
        <div className="flex flex-wrap gap-2">
          <Button
            aria-pressed={i18n.language.startsWith('zh')}
            variant={i18n.language.startsWith('zh') ? 'default' : 'outline'}
            onClick={() => void setLanguage('zh')}
          >
            {t('settings.zh')}
          </Button>
          <Button
            aria-pressed={i18n.language.startsWith('en')}
            variant={i18n.language.startsWith('en') ? 'default' : 'outline'}
            onClick={() => void setLanguage('en')}
          >
            {t('settings.en')}
          </Button>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-mono text-[11px] font-medium tracking-[0.2em] text-ink-400 uppercase">{t('settings.mcp')}</h2>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setMcpOpen(true)}>
              {t('settings.testInvoke')}
            </Button>
            <Button variant="outline" onClick={() => setServers((current) => [...current, emptyServer()])}>
              {t('settings.addServer')}
            </Button>
            <Button onClick={() => void persist()} disabled={loading || saving}>
              {t('settings.saveAll')}
            </Button>
          </div>
        </div>
        {error ? <p className="ui-error" role="alert">{error}</p> : null}
        {loading ? <p className="text-sm text-ink-500">{t('common.loading')}</p> : null}
        {!loading && servers.length === 0 ? (
          <div className="rounded-lg border border-dashed border-ink-300 bg-paper-50 px-6 py-8">
            <p className="font-display text-base text-ink-700">{t('settings.empty')}</p>
          </div>
        ) : null}
        {servers.map((server, index) => (
          <div key={server.id || index} className="grid gap-3 rounded-lg border border-ink-200 bg-paper-white p-5 md:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor={`server-name-${index}`}>{t('settings.serverName')}</Label>
              <Input id={`server-name-${index}`} value={server.name} onChange={(event) => updateAt(index, { name: event.target.value })} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor={`server-url-${index}`}>{t('settings.serverUrl')}</Label>
              <Input id={`server-url-${index}`} value={server.url} onChange={(event) => updateAt(index, { url: event.target.value })} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor={`server-key-${index}`}>{t('settings.apiKey')}</Label>
              <Input
                id={`server-key-${index}`}
                type="password"
                value={server.apiKey ?? ''}
                onChange={(event) => updateAt(index, { apiKey: event.target.value })}
              />
            </div>
            <div className="flex items-end justify-between gap-2">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-vermilion-600"
                  checked={server.enabled}
                  onChange={(event) => updateAt(index, { enabled: event.target.checked })}
                />
                {t('settings.enabled')}
                {server.enabled ? <Badge variant="pine">{t('subAccounts.enabled')}</Badge> : null}
              </label>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  const id = server.id
                  setServers((current) => current.filter((_, i) => i !== index))
                  if (id && !id.startsWith('tmp-')) {
                    void deleteMcpServer(id).catch(() => undefined)
                  }
                }}
              >
                {t('common.delete')}
              </Button>
            </div>
          </div>
        ))}
      </section>
      <McpResultDialog open={mcpOpen} onClose={() => setMcpOpen(false)} />
    </>
  )
}
