//! Settings → About: the printer's time zone and clock (`time_zone`), then the versions VO UI's Settings → About lists that the
//! printer reports, Valve Oil's release (with its dev build) and the QIDI firmware from the status service, and
//! Klipper's, Moonraker's, and the host name from Moonraker.

use crate::data::state::State;
use crate::gfx::geom::Rect;
use crate::gfx::text::TextStyle;
use crate::screens::frame::CONTENT;
use crate::screens::Action;
use crate::ui::frame::Ui;
use crate::ui::step::Step;
use crate::ui::widgets::{self, lh, SEMIBOLD};

const ROW: f32 = 52.0;

/// The rows: (name, value or None when unknown, a note under the value).
pub fn rows(s: &State) -> Vec<(&'static str, Option<String>, Option<String>)> {
    let v = &s.system.versions;
    vec![
        ("VZbot UI", Some(crate::VERSION.into()), Some("на основе Valve Oil, GPLv3".into())),
        ("Klipper", v.klipper.clone(), None),
        ("Moonraker", v.moonraker.clone(), None),
        ("Host name", v.hostname.clone(), None),
    ]
}

pub fn draw(ui: &mut Ui<Action>, s: &State) {
    let c = CONTENT;
    let t = ui.theme;
    let (line, ink, ink_2, ink_3) = (t.line, t.ink, t.ink_2, t.ink_3);
    let rows = rows(s);
    let top = c.y;
    let r = Rect::new(c.x, top, c.w, rows.len() as f32 * ROW);
    widgets::card(ui, r);
    for (i, (name, value, note)) in rows.iter().enumerate() {
        let row = Rect::new(r.x, r.y + i as f32 * ROW, r.w, ROW);
        if i > 0 {
            ui.push(Step::Box { r: Rect::new(row.x, row.y, row.w, 1.0), radius: 0.0, fill: line, ring: None });
        }
        let inner = row.inset_xy(16.0, 0.0);
        let style = TextStyle::new(15.0, 400);
        widgets::text(ui, inner.x, inner.center_y() - lh(15.0) / 2.0, lh(15.0), ui.tr(name), style, ink_2);
        let (text, color, weight) = match value {
            Some(v) => (v.clone(), ink, SEMIBOLD),
            None => (ui.tr("Unknown").to_string(), ink_3, 400),
        };
        let h = lh(15.0) + note.as_ref().map_or(0.0, |_| lh(12.0));
        let top = inner.center_y() - h / 2.0;
        widgets::text_right(ui, inner.right(), top, lh(15.0), &text, TextStyle::new(15.0, weight), color);
        if let Some(n) = note {
            widgets::text_right(ui, inner.right(), top + lh(15.0), lh(12.0), n, TextStyle::new(12.0, 400), ink_3);
        }
    }
}
