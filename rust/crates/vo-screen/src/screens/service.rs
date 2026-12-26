//! Service: VZbot's own page in the rail, through the macros in the printer's Macro.cfg. Filament load and unload at a
//! chosen temperature, homing with the motors synced, the nozzle brush, the bed mesh, the bed's screws, and the light.
//! Everything that moves or heats asks first, and is off while its macro is missing or the printer is busy.

use super::frame::CONTENT;
use super::Action;
use crate::data::lights;
use crate::data::state::State;
use crate::gfx::geom::Rect;
use crate::gfx::icons::Icon;
use crate::gfx::text::TextStyle;
use crate::ui::frame::Ui;
use crate::ui::widgets::{self, lh, ButtonKind, Label, BOLD};

/// The temperatures filament is changed at.
pub const TEMPS: [u32; 5] = [200, 220, 240, 250, 260];

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Op {
    Load,
    Unload,
    Home,
    Clean,
    Mesh,
    Screws,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Act {
    /// Choose a filament temperature (an index into [`TEMPS`]).
    Temp(usize),
    Ask(Op),
    Confirm(Op),
    CoolDown,
    Light,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct ServiceView {
    pub temp: usize,
}

impl Default for ServiceView {
    fn default() -> Self {
        ServiceView { temp: 2 }
    }
}

impl ServiceView {
    fn degrees(&self) -> u32 {
        TEMPS[self.temp.min(TEMPS.len() - 1)]
    }
}

fn command(op: Op) -> &'static str {
    match op {
        Op::Load => "LOAD_FILAMENT",
        Op::Unload => "UNLOAD_FILAMENT",
        Op::Home => "_HOME_ALL",
        Op::Clean => "CLEAN_NOZZLE",
        Op::Mesh => "G29",
        Op::Screws => super::bed_screws::CHECK,
    }
}

pub fn script(op: Op, view: &ServiceView) -> String {
    match op {
        Op::Load | Op::Unload => format!("{} TEMP={}", command(op), view.degrees()),
        _ => command(op).into(),
    }
}

/// Why `op` can't be sent now. A paused print may change its filament; nothing else may move it off the part.
pub fn blocked(s: &State, op: Op) -> Option<&'static str> {
    let p = &s.printer;
    if !s.connected || !p.ready() {
        return Some("Klipper не готов.");
    }
    if !s.commands.iter().any(|c| c == command(op)) {
        return Some("Такого макроса нет в конфиге принтера.");
    }
    let filament = matches!(op, Op::Load | Op::Unload);
    if p.printing() || (!filament && p.job_active()) {
        return Some("Идёт печать.");
    }
    if p.text("idle_timeout", "state").eq_ignore_ascii_case("printing") {
        return Some("Принтер ещё выполняет прошлую команду.");
    }
    if op == Op::Clean && !["x", "y", "z"].iter().all(|a| p.text("toolhead", "homed_axes").contains(a)) {
        return Some("Сначала базирование.");
    }
    None
}

/// Whether the heaters may be turned off here: never under a print, which would lose it.
pub fn can_cool(s: &State) -> bool {
    s.connected && s.printer.ready() && !s.printer.job_active()
}

pub fn question(op: Op, view: &ServiceView) -> (&'static str, String) {
    let heat = format!("Сопло нагреется до {} °C и останется горячим.", view.degrees());
    match op {
        Op::Load => ("Загрузить филамент?", format!("{heat} Вставьте пруток до шестерён экструдера.")),
        Op::Unload => ("Выгрузить филамент?", heat),
        Op::Home => ("Базировать с синхронизацией?", "G28, затем моторы X и Y подстроятся друг под друга.".into()),
        Op::Clean => ("Почистить сопло?", "Голова поедет к щётке у передней стенки.".into()),
        Op::Mesh => ("Снять полную сетку стола?", "Базирование и скан всего стола. Уберите всё со стола.".into()),
        Op::Screws => ("Проверить винты стола?", "Базирование и замер у каждого винта.".into()),
    }
}

fn button(ui: &mut Ui<Action>, s: &State, r: Rect, kind: ButtonKind, op: Op, text: &'static str, icon: Icon) {
    let label = Label::new(text, 16.0).icon(icon, 19.0);
    let on = blocked(s, op).is_none();
    widgets::button(ui, r, kind, label, Action::Service(Act::Ask(op)), on);
}

fn nozzle(s: &State) -> String {
    let now = s.printer.num("extruder", "temperature").map_or("—".into(), |t| format!("{t:.0}"));
    match s.printer.num("extruder", "target").filter(|t| *t > 0.0) {
        Some(t) => format!("Сопло {now} → {t:.0} °C"),
        None => format!("Сопло {now} °C"),
    }
}

pub fn draw(ui: &mut Ui<Action>, s: &State, view: &ServiceView) {
    let (ink_2, gap) = (ui.theme.ink_2, 10.0);
    let (top, bottom) = CONTENT.split_top(212.0, 12.0);
    widgets::card(ui, top);
    let inner = top.inset(16.0);
    widgets::section_label(ui, inner.x, inner.y + 3.0, "Филамент");
    let style = TextStyle::new(15.0, BOLD);
    widgets::text_right(ui, inner.right(), inner.y, lh(15.0), &nozzle(s), style, ink_2);
    let row = Rect::new(inner.x, inner.y + 34.0, inner.w, 56.0);
    let heating = s.printer.num("extruder", "target").unwrap_or(0.0) > 0.0;
    let n = TEMPS.len() as f32;
    let cool = 168.0;
    let w = (row.w - cool - gap * n) / n;
    for (i, t) in TEMPS.iter().enumerate() {
        let r = Rect::new(row.x + i as f32 * (w + gap), row.y, w, row.h);
        let kind = if i == view.temp { ButtonKind::On } else { ButtonKind::Plain };
        widgets::button(ui, r, kind, Label::new(&format!("{t}°"), 18.0), Action::Service(Act::Temp(i)), true);
    }
    let r = Rect::new(row.right() - cool, row.y, cool, row.h);
    let label = Label::new("Охладить", 16.0).icon(Icon::Snowflake, 19.0);
    widgets::button(ui, r, ButtonKind::Plain, label, Action::Service(Act::CoolDown), can_cool(s) && heating);
    let row = Rect::new(inner.x, inner.bottom() - 74.0, inner.w, 74.0);
    let half = (row.w - gap) / 2.0;
    let left = Rect::new(row.x, row.y, half, row.h);
    button(ui, s, left, ButtonKind::Primary, Op::Load, "Загрузить", Icon::ArrowDownToLine);
    let right = Rect::new(row.x + half + gap, row.y, half, row.h);
    button(ui, s, right, ButtonKind::Plain, Op::Unload, "Выгрузить", Icon::ArrowUpFromLine);

    widgets::card(ui, bottom);
    let inner = bottom.inset(16.0);
    widgets::section_label(ui, inner.x, inner.y, "Обслуживание");
    let grid = Rect::new(inner.x, inner.y + 24.0, inner.w, inner.h - 24.0);
    let (w, h) = ((grid.w - gap * 2.0) / 3.0, (grid.h - gap) / 2.0);
    let cell = |i: usize| Rect::new(grid.x + (i % 3) as f32 * (w + gap), grid.y + (i / 3) as f32 * (h + gap), w, h);
    let ops = [
        (Op::Home, "Дом + синхр.", Icon::House),
        (Op::Clean, "Чистка сопла", Icon::Droplets),
        (Op::Mesh, "Сетка стола", Icon::LayoutGrid),
        (Op::Screws, "Винты стола", Icon::Scale),
    ];
    for (i, (op, text, icon)) in ops.into_iter().enumerate() {
        button(ui, s, cell(i), ButtonKind::Plain, op, text, icon);
    }
    if lights::has_caselight(&s.printer) {
        let kind = if lights::caselight_on(&s.printer) { ButtonKind::On } else { ButtonKind::Plain };
        let label = Label::new("Подсветка", 16.0).icon(Icon::Lightbulb, 19.0);
        widgets::button(ui, cell(4), kind, label, Action::Service(Act::Light), s.printer.ready());
    }
}

/// Home's card beside the last print.
pub fn home_card(ui: &mut Ui<Action>, r: Rect, s: &State) {
    let ink_2 = ui.theme.ink_2;
    widgets::card(ui, r);
    let inner = r.inset(16.0);
    widgets::section_label(ui, inner.x, inner.y, "Филамент");
    let style = TextStyle::new(15.0, BOLD);
    widgets::text_fit(ui, inner.x, inner.y + 20.0, lh(15.0), &nozzle(s), style, ink_2, inner.w);
    let area = Rect::new(inner.x, inner.y + 50.0, inner.w, inner.h - 50.0);
    let h = (area.h - 10.0) / 2.0;
    let load = Rect::new(area.x, area.y, area.w, h);
    button(ui, s, load, ButtonKind::Plain, Op::Load, "Загрузить", Icon::ArrowDownToLine);
    let unload = Rect::new(area.x, area.y + h + 10.0, area.w, h);
    button(ui, s, unload, ButtonKind::Plain, Op::Unload, "Выгрузить", Icon::ArrowUpFromLine);
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    const OPS: [Op; 6] = [Op::Load, Op::Unload, Op::Home, Op::Clean, Op::Mesh, Op::Screws];

    fn state(print: &str, homed: &str, idle: &str) -> State {
        let mut s = State { connected: true, ..State::default() };
        s.commands = OPS.iter().map(|op| command(*op).to_string()).collect();
        s.printer.set_objects(&json!({"objects": ["webhooks", "print_stats", "toolhead", "idle_timeout", "extruder"]}));
        s.printer.merge(&json!({"webhooks": {"state": "ready"}, "print_stats": {"state": print},
            "toolhead": {"homed_axes": homed}, "idle_timeout": {"state": idle}}));
        s
    }

    fn open(s: &State) -> Vec<Op> {
        OPS.into_iter().filter(|op| blocked(s, *op).is_none()).collect()
    }

    #[test]
    fn nothing_moves_or_heats_during_a_print() {
        assert!(open(&state("printing", "xyz", "Printing")).is_empty());
        assert!(open(&state("printing", "xyz", "Ready")).is_empty());
        assert!(!can_cool(&state("printing", "xyz", "Printing")) && !can_cool(&state("paused", "xyz", "Ready")));
    }

    #[test]
    fn a_paused_print_only_changes_filament() {
        assert_eq!(open(&state("paused", "xyz", "Ready")), [Op::Load, Op::Unload]);
    }

    #[test]
    fn idle_offers_all_and_the_brush_only_when_homed() {
        assert_eq!(open(&state("standby", "xyz", "Ready")), OPS);
        assert!(!open(&state("standby", "xy", "Ready")).contains(&Op::Clean));
        assert!(open(&state("standby", "xyz", "Printing")).is_empty(), "another command still runs");
    }

    #[test]
    fn off_without_klipper_or_the_macro() {
        let mut s = state("standby", "xyz", "Ready");
        s.commands.clear();
        assert!(open(&s).is_empty());
        let mut s = state("standby", "xyz", "Ready");
        s.printer.merge(&json!({"webhooks": {"state": "shutdown"}}));
        assert!(open(&s).is_empty());
    }

    #[test]
    fn scripts() {
        let view = ServiceView::default();
        assert_eq!(script(Op::Load, &view), "LOAD_FILAMENT TEMP=240");
        assert_eq!(script(Op::Unload, &ServiceView { temp: 4 }), "UNLOAD_FILAMENT TEMP=260");
        assert_eq!(script(Op::Home, &view), "_HOME_ALL");
        assert_eq!(script(Op::Mesh, &view), "G29");
    }
}
