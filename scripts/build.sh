#!/bin/bash
# Builds the web page, the touchscreen app, and vzbot-ui-package.tgz, which is what goes on the printer.
# Needs Node.js 24, Rust 1.97.1 with the aarch64-unknown-linux-musl target, and tar. Runs on Linux, macOS, and Git Bash.
set -euo pipefail
cd "$(dirname "$0")/.."
export VO_UI_VERSION
VO_UI_VERSION=$(sed -n 's/^pub const VERSION: &str = "\(.*\)";/\1/p' rust/crates/vo-screen/src/lib.rs)
TARGET=aarch64-unknown-linux-musl
echo "== VZbot UI $VO_UI_VERSION"

(cd ui && { [ -d node_modules ] || npm ci; } && node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit &&
    node node_modules/vite/bin/vite.js build --outDir ../dist-vzbot --emptyOutDir)

# Without the remaps, the program would carry the builder's home folder in its panic messages.
here=$PWD; cargo_home=${CARGO_HOME:-$HOME/.cargo}
if command -v cygpath > /dev/null; then here=$(cygpath -m "$here"); cargo_home=$(cygpath -m "$cargo_home"); fi
export CARGO_TARGET_AARCH64_UNKNOWN_LINUX_MUSL_RUSTFLAGS="-C link-self-contained=yes --remap-path-prefix=$cargo_home=/cargo --remap-path-prefix=$here=/src"
(cd rust && cargo build --release --locked --target "$TARGET" -p vzbot-screen)

rm -rf build; mkdir -p build/vzbot-ui/bin
cp -r dist-vzbot build/vzbot-ui/web
cp "${CARGO_TARGET_DIR:-rust/target}/$TARGET/release/vzbot-screen" build/vzbot-ui/bin/
cp -r pi LICENSE THIRD_PARTY_NOTICES.md LICENSES build/vzbot-ui/
tar -C build --owner=1000 --group=1000 --mode='u=rwX,go=rX' -czf vzbot-ui-package.tgz vzbot-ui
ls -l vzbot-ui-package.tgz
