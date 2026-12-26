import type { ReactNode } from 'react'
import { Camera, ChevronLeft, ChevronRight, Film, Folder, Info, Layers, Move, SlidersHorizontal, Thermometer } from 'lucide-react'
import { Spinner } from '../components/ui'
import { DashboardPage, regionPage, type Placement } from '../dashboard'
import { useMedia } from '../lib/browser'
import { href, useSubPath } from '../lib/router'
import { useConnected, usePrinter } from '../state/printer'
import { t, type MessageKey } from '../i18n'
import { GeneralSettings } from '../components/settings/General'
import { ToolheadSettings } from '../components/settings/Toolhead'
import { CameraSettings } from '../components/settings/Cameras'
import { PresetSettings } from '../components/settings/Presets'
import { FilesSettings } from '../components/settings/FilesSettings'
import { GcodePreviewSettings } from '../components/settings/GcodePreviewSettings'
import { TimelapseSettingsSection } from '../components/settings/Timelapse'
import { AboutSettings } from '../components/settings/About'

// Settings, one section per sub-route (#/settings/cameras). Wide screens show the list of sections beside the open one;
// phones show the list on #/settings and each section on its own page. The Valve Oil section of the Fluidd fork's
// settings is the Updates screen here, which the list links to.

// `key` names the section's label and description in the settings messages (settings.sections.<key>).
type Section = { id: string; key: string; icon: ReactNode; body: () => ReactNode; when?: (components: string[]) => boolean }

const I = 17
const SECTIONS: Section[] = [
  { id: 'general', key: 'general', icon: <SlidersHorizontal size={I} />, body: () => <GeneralSettings /> },
  { id: 'toolhead', key: 'toolhead', icon: <Move size={I} />, body: () => <ToolheadSettings /> },
  { id: 'cameras', key: 'cameras', icon: <Camera size={I} />, body: () => <CameraSettings /> },
  { id: 'presets', key: 'presets', icon: <Thermometer size={I} />, body: () => <PresetSettings /> },
  { id: 'files', key: 'files', icon: <Folder size={I} />, body: () => <FilesSettings /> },
  { id: 'gcode-preview', key: 'gcode_preview', icon: <Layers size={I} />, body: () => <GcodePreviewSettings /> },
  { id: 'timelapse', key: 'timelapse', icon: <Film size={I} />, body: () => <TimelapseSettingsSection />, when: (c) => c.includes('timelapse') },
  { id: 'about', key: 'about', icon: <Info size={I} />, body: () => <AboutSettings /> },
]
const sectionLabel = (s: Section) => t(`settings.sections.${s.key}.label` as MessageKey)
const sectionSub = (s: Section) => t(`settings.sections.${s.key}.sub` as MessageKey)

export function SettingsScreen() {
  const [sub] = useSubPath()
  const components = usePrinter((s) => s.server?.components ?? [])
  const open = useConnected()
  const sections = SECTIONS.filter((s) => !s.when || s.when(components))
  const current = sections.find((s) => s.id === sub)
  const wide = useMedia('(min-width: 1024px)')
  const showNavigation = wide || !current
  const showSection = wide || !!current
  const placements: Placement[] = [
    ...(showNavigation ? [{ id: 'navigation', x: 0, y: 0, width: 1, sizing: 'intrinsic' as const, sticky: wide }] : []),
    ...(showSection ? [{ id: 'section', x: wide ? 1 : 0, y: wide ? 0 : 1, width: wide ? 3 : 1, sizing: 'intrinsic' as const }] : []),
  ]
  const definition = regionPage({
    route: 'settings',
    title: current ? (
      <span className="flex items-center gap-1.5">
        <a href={href('settings')} className="iconbtn -ml-2 lg:hidden" aria-label={t('settings.screen.back')}>
          <ChevronLeft size={20} />
        </a>
        <span className="lg:hidden">{sectionLabel(current)}</span>
        <span className="hidden lg:inline">{t('settings.screen.title')}</span>
      </span>
    ) : t('settings.screen.title'),
    regions: {
      navigation: () => (
        <nav className="grid gap-1.5" aria-label={t('settings.screen.sections')}>
          {sections.map((s) => (
            <NavRow key={s.id} href={href('settings', s.id)} icon={s.icon} title={sectionLabel(s)} sub={sectionSub(s)} on={(current ?? (sub ? undefined : sections[0]))?.id === s.id} />
          ))}
        </nav>
      ),
      section: () => (
        <div className="grid min-w-0 content-start gap-3.5">
          {/* The database is read on mount, so the sections wait for Moonraker to answer. */}
          {open ? (current ?? sections[0]).body() : (
            <div className="card flex items-center gap-2.5 text-ink-2">
              <Spinner size={14} /> {t('settings.screen.waiting')}
            </div>
          )}
        </div>
      ),
    },
    grid: { mode: 'flow', columns: wide ? 4 : 1, gap: 14, placements },
  })
  return <DashboardPage definition={definition} />
}

/** A link in the list of sections; `on` is given for a section, which is outlined when open and has an arrow only on phones. */
function NavRow({ href, icon, title, sub, on }: { href: string; icon: ReactNode; title: string; sub: string; on?: boolean }) {
  return (
    <a href={href} className={`link-row py-2.5! ${on ? 'lg:shadow-[0_0_0_1px_var(--accent)]!' : ''}`} aria-current={on ? 'page' : undefined}>
      <span className={`ic h-[34px]! w-[34px]! ${on ? 'lg:bg-accent-tint!' : ''}`}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className={`block font-semibold ${on ? 'lg:text-accent-ink' : ''}`}>{title}</span>
        <span className={`block truncate text-[12px] text-ink-3`}>{sub}</span>
      </span>
      <ChevronRight size={16} className={`flex-none text-ink-3 ${on == null ? '' : 'lg:hidden'}`} />
    </a>
  )
}
