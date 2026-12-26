# VZbot UI

A web page and an 800×480 touchscreen app for a **VZbot** printer running Klipper. It is a modified version of [Valve Oil](https://github.com/thelegendtubaguy/Valve-Oil) 26.12.23.2 by thelegendtubaguy, which is made for QIDI printers. The full guide is in Russian: [README.md](README.md).

![The touchscreen app](docs/screens.png)

> [!WARNING]
> This was made for one particular printer. Heating, fans, light, emergency stop, restarts, a reboot, and a simulated print without motion were tested. **Homing, bed mesh, bed screws, nozzle cleaning, filament load and unload, and a real print from this screen were not.** Stay at the emergency stop the first time you use them.

- The web page runs on port **81**; Mainsail stays on port 80.
- The touchscreen app replaces KlipperScreen. If it can't start, KlipperScreen comes back by itself.
- Both can be shown in English, but the filament and service texts are in Russian only.

## Requirements

- A Raspberry Pi with a 64-bit system (`aarch64`), user `pi`, home folder `/home/pi`.
- Klipper, Moonraker, Mainsail, and nginx, set up as MainsailOS does it, and KlipperScreen.
- An 800×480 panel at `/dev/fb0`.
- Service buttons use these commands: `LOAD_FILAMENT TEMP=`, `UNLOAD_FILAMENT TEMP=`, `_HOME_ALL`, `CLEAN_NOZZLE`, `G29`, `SCREWS_TILT_CALCULATE` (touchscreen), and `BED_LEVEL_SCREWS_TUNE` (web). A button without its command stays off or hidden.
- Fans `fan`, `fan_generic aux_fan`, and `fan_generic exhaust_fan` (set with `M106 P2` and `M106 P3`), and the light `output_pin LED`.

## Install

On the Raspberry Pi, while nothing is printing:

```bash
cd ~
wget https://github.com/Vladblad98/vzbot-ui/releases/latest/download/vzbot-ui-package.tgz
tar -xzf vzbot-ui-package.tgz
bash ~/vzbot-ui/pi/vzbot-ui.sh install      # web page on port 81; the touchscreen stays as it was
bash ~/vzbot-ui/pi/vzbot-ui.sh screen-on    # try the new touchscreen app until the next reboot
bash ~/vzbot-ui/pi/vzbot-ui.sh screen-keep  # keep it after reboots
```

`screen-off` brings KlipperScreen back, `status` shows what runs, and `remove` undoes the installation.

## Build

With Node.js 24 and Rust 1.97.1: `rustup target add aarch64-unknown-linux-musl`, then `bash scripts/build.sh`. It makes `vzbot-ui-package.tgz`.

## License

[GPL-3.0-only](LICENSE), like Valve Oil. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). This is an unofficial modification that the authors of Valve Oil, Klipper, and VzBot don't support. It comes with no warranty, and it controls heaters and motors, so don't leave the printer unattended.
