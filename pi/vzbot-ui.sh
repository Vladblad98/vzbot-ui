#!/bin/bash
# VZbot UI: web page on port 81 and touchscreen app.
#   install      put both in place (the touchscreen still shows KlipperScreen)
#   screen-on    try the new touchscreen app; a reboot brings KlipperScreen back
#   screen-keep  keep the new touchscreen app after reboots too
#   screen-off   back to KlipperScreen
#   remove       remove everything this script added
#   status       show what runs now
set -u
HERE=/home/pi/vzbot-ui
SITE=/etc/nginx/sites-available/vzbot-ui
LINK=/etc/nginx/sites-enabled/vzbot-ui
UNIT=/etc/systemd/system/vzbot-screen.service

die() { echo "ОШИБКА: $*" >&2; exit 1; }

not_printing() {
    local s
    s=$(curl -s -m 5 'http://127.0.0.1:7125/printer/objects/query?print_stats=state&virtual_sdcard=is_active' |
        python3 -c 'import json,sys; s=json.load(sys.stdin)["result"]["status"]; print(s["print_stats"]["state"], s["virtual_sdcard"]["is_active"])' 2>/dev/null)
    case "$s" in
        "") echo "Klipper не отвечает, печати быть не может. Продолжаю." ;;
        printing*|paused*|*True) die "принтер печатает или на паузе ($s). Ничего не сделано." ;;
    esac
}

case "${1:-status}" in
install)
    not_printing
    [ -f "$HERE/web/index.html" ] || die "нет файлов $HERE/web"
    [ -f "$HERE/bin/vzbot-screen" ] || die "нет файла $HERE/bin/vzbot-screen"
    chmod -R a+rX "$HERE"; chmod 755 "$HERE/bin/vzbot-screen"
    "$HERE/bin/vzbot-screen" --version || die "программа экрана не запускается"
    ss -ltn | grep -q ':81 ' && [ ! -e "$LINK" ] && die "порт 81 уже занят"
    sudo install -m 644 "$HERE/pi/vzbot-ui.nginx" "$SITE" || die "нет прав"
    sudo ln -sfn "$SITE" "$LINK"
    if ! sudo nginx -t; then
        sudo rm -f "$LINK" "$SITE"
        die "nginx не принял настройку, она убрана. Mainsail работает как раньше."
    fi
    sudo systemctl reload nginx || die "nginx не перечитал настройку"
    sudo install -m 644 "$HERE/pi/vzbot-screen.service" "$UNIT"
    sudo systemctl daemon-reload
    sleep 1
    echo "Mainsail:  $(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:80/)"
    echo "VZbot UI:  $(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:81/)"
    echo "Готово: http://$(hostname -I | cut -d' ' -f1):81  Экран пока прежний, новый: $0 screen-on"
    ;;
screen-on)
    not_printing
    [ -f "$UNIT" ] || die "сначала install"
    sudo systemctl reset-failed vzbot-screen 2>/dev/null
    sudo systemctl start vzbot-screen
    sleep 8
    if systemctl is-active -q vzbot-screen; then
        echo "Новый экран работает. Вернуть старый: $0 screen-off (или перезагрузка)"
    else
        journalctl -u vzbot-screen -n 20 --no-pager 2>/dev/null || sudo journalctl -u vzbot-screen -n 20 --no-pager
        sudo systemctl stop vzbot-screen
        sudo systemctl start KlipperScreen
        die "новый экран не запустился, KlipperScreen возвращён"
    fi
    ;;
screen-keep)
    systemctl is-active -q vzbot-screen || die "новый экран сейчас не работает, сначала screen-on"
    sudo systemctl enable vzbot-screen && sudo systemctl disable KlipperScreen
    echo "Новый экран будет и после перезагрузки. Вернуть старый: $0 screen-off"
    ;;
screen-off)
    sudo systemctl disable vzbot-screen 2>/dev/null
    sudo systemctl stop vzbot-screen 2>/dev/null
    sudo systemctl enable KlipperScreen
    sudo systemctl start KlipperScreen
    sleep 3
    systemctl is-active -q KlipperScreen && echo "KlipperScreen вернулся." || die "KlipperScreen не запустился"
    ;;
remove)
    not_printing
    "$0" screen-off
    sudo rm -f "$LINK" "$SITE" "$UNIT"
    sudo systemctl daemon-reload
    sudo nginx -t && sudo systemctl reload nginx
    echo "Убрано. Папку можно удалить: rm -rf $HERE"
    ;;
status)
    echo "KlipperScreen: $(systemctl is-active KlipperScreen) / $(systemctl is-enabled KlipperScreen 2>/dev/null)"
    echo "Новый экран:   $(systemctl is-active vzbot-screen) / $(systemctl is-enabled vzbot-screen 2>/dev/null)"
    echo "Mainsail :80   $(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:80/)"
    echo "VZbot UI :81   $(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:81/)"
    ;;
*) die "команды: install screen-on screen-keep screen-off remove status" ;;
esac
