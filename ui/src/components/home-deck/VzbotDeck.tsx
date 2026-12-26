// VZbot's card on Home: filament and service, through the macros in Macro.cfg. Each button shows only when its macro
// is loaded, and waits for a print the way the macro does. Anything that moves or heats asks first.
import { useState } from 'react'
import { ArrowDownToLine, ArrowUpFromLine, Brush, CircleDot, Grid3x3, House, Ruler, Snowflake } from 'lucide-react'
import { send } from '../control/common'
import { Card, confirm } from '../ui'
import { useHasCommand, useKlippyReady, usePrinter } from '../../state/printer'
import { useJobActive } from '../../state/job'
import { useStored } from '../../lib/browser'
import { usePhoneFold } from './fold'

/* i18n-ignore: this card is for one printer, whose operator reads Russian. */
const TEMPS = [220, 240, 250, 260]

export function VzbotDeck() {
  const fold = usePhoneFold('vzbot')
  const ready = useKlippyReady()
  const active = useJobActive()
  const printing = usePrinter((s) => s.status.print_stats?.state === 'printing')
  const working = usePrinter((s) => s.status.idle_timeout?.state === 'Printing')
  const homed = usePrinter((s) => s.status.toolhead?.homed_axes === 'xyz')
  const nozzle = usePrinter((s) => Math.round(Number(s.status.extruder?.temperature ?? 0)))
  const target = usePrinter((s) => Math.round(Number(s.status.extruder?.target ?? 0)))
  const [stored, setTemp] = useStored<string>('vzbot-filament-temp', '240')
  const temp = TEMPS.includes(Number(stored)) ? Number(stored) : 240
  const [sending, setSending] = useState(false)
  const has = {
    load: useHasCommand('LOAD_FILAMENT'),
    unload: useHasCommand('UNLOAD_FILAMENT'),
    clean: useHasCommand('CLEAN_NOZZLE'),
    home: useHasCommand('_HOME_ALL'),
    mesh: useHasCommand('G29'),
    screws: useHasCommand('BED_LEVEL_SCREWS_TUNE'),
  }
  // A paused print may change its filament (M600); it may not home, probe, or clean, which would move off the part.
  const filamentOff = !ready || printing || working || sending
  const serviceOff = !ready || active || working || sending
  const run = async (title: string, body: string, gcode: string) => {
    if (!(await confirm({ title, body, confirm: 'Выполнить' }))) return
    setSending(true)
    try {
      await send(gcode)
    } finally {
      setSending(false)
    }
  }
  const heat = `Сопло нагреется до ${temp} °C (сейчас ${nozzle} °C) и останется горячим.`
  return (
    <Card fold={fold} icon={<CircleDot size={14} />} title="Филамент и сервис" aside={target > 0 ? `${nozzle} / ${target} °C` : `${nozzle} °C`}>
      <div className="grid gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Температура смены филамента">
          <span className="lbl mr-1">Нагрев</span>
          {TEMPS.map((v) => (
            <button key={v} type="button" className={`btn btn-sm num ${v === temp ? 'btn-primary' : ''}`} aria-pressed={v === temp} onClick={() => setTemp(String(v))}>
              {v}°
            </button>
          ))}
          {target > 0 && !active && (
            <button type="button" className="btn btn-sm ml-auto" disabled={!ready} onClick={() => send('M104 S0')}>
              <Snowflake size={13} /> Остудить
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {has.load && (
            <button type="button" className="btn btn-primary" disabled={filamentOff} onClick={() => run('Загрузить филамент?', `${heat} Вставь пруток до шестерён экструдера.`, `LOAD_FILAMENT TEMP=${temp}`)}>
              <ArrowDownToLine size={14} /> Загрузить
            </button>
          )}
          {has.unload && (
            <button type="button" className="btn" disabled={filamentOff} onClick={() => run('Выгрузить филамент?', heat, `UNLOAD_FILAMENT TEMP=${temp}`)}>
              <ArrowUpFromLine size={14} /> Выгрузить
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {has.home && (
            <button type="button" className="btn btn-sm" disabled={serviceOff} onClick={() => run('Базировать с синхронизацией?', 'G28, затем SYNC_MOTORS: моторы X и Y пошумят и подстроятся.', '_HOME_ALL')}>
              <House size={13} /> Дом + синхр.
            </button>
          )}
          {has.clean && (
            <button type="button" className="btn btn-sm" disabled={serviceOff || !homed} title={homed ? undefined : 'Сначала базирование'} onClick={() => run('Почистить сопло?', 'Голова поедет к щётке у передней стенки.', 'CLEAN_NOZZLE')}>
              <Brush size={13} /> Чистка сопла
            </button>
          )}
          {has.mesh && (
            <button type="button" className="btn btn-sm" disabled={serviceOff} onClick={() => run('Снять полную сетку стола?', 'Принтер выполнит базирование и просканирует стол. Чтобы сохранить сетку, потом нажми SAVE_CONFIG вверху.', 'G29')}>
              <Grid3x3 size={13} /> Сетка стола
            </button>
          )}
          {has.screws && (
            <button type="button" className="btn btn-sm" disabled={serviceOff} onClick={() => run('Проверить винты стола?', 'Принтер выполнит базирование и напишет в консоль, на сколько крутить винты.', 'BED_LEVEL_SCREWS_TUNE')}>
              <Ruler size={13} /> Винты стола
            </button>
          )}
        </div>
      </div>
    </Card>
  )
}
