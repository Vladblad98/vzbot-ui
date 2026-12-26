import { useEffect, useState } from 'react'
import { ExternalLink, Info } from 'lucide-react'
import { Card, KV } from '../ui'
import { mainsailUrl } from '../../lib/links'
import { client, useConnected } from '../../state/printer'
import { t } from '../../i18n'
import { klipperVersion, moonrakerVersion } from './versions'

type Versions = { klipper?: string; moonraker?: string; hostname?: string }

function useVersions(): Versions {
  const open = useConnected()
  const [v, setV] = useState<Versions>({})
  useEffect(() => {
    if (!open) return
    client
      .call<{ software_version?: string; klipper_path?: string; hostname?: string }>('printer.info')
      .then((r) => setV((x) => ({ ...x, klipper: klipperVersion(r), hostname: r.hostname })))
      .catch(() => {})
    client
      .call<{ moonraker_version?: string; api_version_string?: string }>('server.info')
      .then((r) => setV((x) => ({ ...x, moonraker: moonrakerVersion(r) })))
      .catch(() => {})
  }, [open])
  return v
}

export function AboutSettings() {
  const v = useVersions()
  const rows: [string, string, string | undefined][] = [
    ['ui', 'VZbot UI', __APP_VERSION__],
    ['klipper', 'Klipper', v.klipper],
    ['moonraker', 'Moonraker', v.moonraker],
    ['hostname', t('settings.about.host_name'), v.hostname],
  ]
  return (
    <Card title={t('settings.about.title')} icon={<Info size={14} />}>
      <div className="grid">
        {rows.map(([id, k, value]) => (
          <KV key={id} k={k} vClassName="[overflow-wrap:anywhere]">
            {value || <span className="font-normal text-ink-3">{t('common.unknown')}</span>}
          </KV>
        ))}
      </div>
      {/* i18n-ignore: this build is for one printer, whose operator reads Russian. */}
      <p className="mt-3 mb-0 text-[12.5px] text-ink-3">Изменённая версия Valve Oil UI 26.12.23.2 для VZbot. Автор оригинала thelegendtubaguy, лицензия GPLv3.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a className="btn btn-sm" href="https://github.com/thelegendtubaguy/Valve-Oil" target="_blank" rel="noopener noreferrer">
          {t('settings.about.github')} <ExternalLink size={13} />
        </a>
        <a className="btn btn-sm" href={mainsailUrl()} target="_blank" rel="noopener noreferrer">
          Mainsail <ExternalLink size={13} />
        </a>
      </div>
    </Card>
  )
}
