import { Segmented } from '../components/ui'
import { DashboardPage, regionPage, stack } from '../dashboard'
import { href, useSubPath } from '../lib/router'
import { useLoadSystemInfo } from '../components/system/system-info'
import { Overview } from '../components/system/Overview'
import { Services } from '../components/system/Services'
import { Logs } from '../components/system/Logs'
import { t, type MessageKey } from '../i18n'

const TABS = ['overview', 'services', 'logs'] as const
type Tab = (typeof TABS)[number]

export function SystemScreen() {
  const [sub] = useSubPath()
  const tab: Tab = TABS.some((v) => v === sub) ? (sub as Tab) : 'overview'
  // Overview and Services show it; Logs and Diagnostics don't.
  useLoadSystemInfo(tab === 'overview' || tab === 'services')
  const definition = regionPage({
    route: 'system', title: t('system.title'),
    regions: {
      tabs: () => <Segmented value={tab} label={t('system.title')} options={TABS.map((v) => ({ value: v, label: t(`system.tabs.${v}` as MessageKey), href: v === 'overview' ? href('system') : href('system', v) }))} />,
      overview: () => <Overview />,
      services: () => <Services />,
      logs: () => <Logs />,
    },
    grid: stack(['tabs', tab]),
  })
  return <DashboardPage definition={definition} />
}
