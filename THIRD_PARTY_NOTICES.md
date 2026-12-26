# Third-party notices

VZbot UI is a modified version of [Valve Oil](https://github.com/thelegendtubaguy/Valve-Oil) 26.12.23.2 by thelegendtubaguy, licensed under the GNU General Public License version 3 only ([LICENSE](LICENSE)). It was modified for VZbot on 2026-12-26; `README.md` lists the changes, and the repository's first commit holds the unmodified files. The changes are under the same licence.

It includes, through Valve Oil:

| Part | Where | Licence |
|---|---|---|
| [klipper-phase-correction](https://github.com/tetsu97/klipper-phase-correction) by tetsu97, following Prusa Research's Buddy firmware | `ui/src/components/tune/phase-math.ts` | GPL-3.0 |
| [Valve Tag](https://github.com/brandonblock/valve-tag) mark by brandonblock | `ui/public/valve-tag-mark.svg` | GPL-3.0 |
| Beautiful UI | `ui/` | MIT ([text](LICENSES/Beautiful-UI-MIT.txt)) |
| Lucide icons | `ui/`, `rust/crates/vo-screen` | ISC ([text](LICENSES/lucide-ISC.txt)) |
| Montserrat | `scripts/fonts`, `ui/` | OFL 1.1 ([text](LICENSES/Montserrat-OFL-1.1.txt)) |
| M PLUS 1 | `scripts/fonts` | OFL 1.1 ([text](LICENSES/MPLUS1-OFL-1.1.txt)) |
| Noto Sans SC | `scripts/fonts` | OFL 1.1 ([text](LICENSES/NotoSansSC-OFL-1.1.txt)) |

- The Rust libraries built into `vzbot-screen` and their licence texts: [LICENSES/rust-crates.txt](LICENSES/rust-crates.txt).
- The JavaScript libraries in the web page and their licence texts: `licenses.md` in the built page, `web/licenses.md` in the package.
