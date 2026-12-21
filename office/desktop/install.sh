#!/bin/bash
# Provision an otherwise fresh, dedicated HQ guest. Never restart an active graphical session.
set -euo pipefail
export PATH=/usr/sbin:/usr/bin:/sbin:/bin LC_ALL=C
umask 022
cd "$(dirname "$0")"

fail() { printf '%s\n' "$1" >&2; exit 1; }
[[ $EUID -eq 0 ]] || fail 'Απαιτείται root στην αποκλειστική VM του Bcoders.'
for tool in lightdm startxfce4 xfce4-panel xfwm4 xfdesktop x11vnc xauth xrandr xset pgrep runuser systemctl; do
    command -v "$tool" >/dev/null || fail "Λείπει το $tool."
done
for file in /usr/share/xsessions/xfce.desktop /usr/share/xgreeters/lightdm-gtk-greeter.desktop \
            /etc/pam.d/lightdm-autologin /usr/lib/systemd/system/lightdm.service; do
    test -f "$file" || fail "Λείπει το $file."
done
test -x /opt/codex-chromium/chrome || fail 'Λείπει το εκτελέσιμο Chromium.'
password=/etc/bcoders/monitor/passwd
[[ -f $password && ! -L $password && $(stat -c '%U:%G:%a' "$password") == root:bc-screen:640 ]] ||
    fail 'Απαιτείται αρχείο VNC root:bc-screen με δικαιώματα 0640.'
[[ $(stat -c '%s' "$password") =~ ^(8|16)$ ]] || fail 'Αναμένεται δυαδικό αρχείο κωδικού VNC.'
dm=/etc/X11/default-display-manager
aliasfile=/etc/systemd/system/display-manager.service
[[ ! -e $dm || $(<"$dm") == /usr/sbin/lightdm ]] || fail 'Είναι ήδη ρυθμισμένος άλλος display manager.'
if [[ -L $aliasfile || -e $aliasfile ]]; then
    [[ $aliasfile -ef /usr/lib/systemd/system/lightdm.service ]] || fail 'Υπάρχει διαφορετική υπηρεσία γραφικού περιβάλλοντος.'
fi

home=/home/bc-desk
if ! id bc-desk >/dev/null 2>&1; then
    [[ ! -e $home && ! -L $home ]] || fail 'Ο κατάλογος bc-desk προϋπάρχει.'
    useradd --create-home --home-dir "$home" --shell /bin/bash --user-group --comment 'Bcoders HQ' bc-desk
fi
[[ $(getent passwd bc-desk | cut -d: -f6-7) == "$home:/bin/bash" && $(id -Gn bc-desk) == bc-desk &&
   $(id -u bc-desk) -ge 1000 && ! -L $home && $(stat -c %U "$home") == bc-desk &&
   $(passwd -S bc-desk | awk '{print $2}') == L ]] || fail 'Μη αναμενόμενα δικαιώματα ή ταυτότητα bc-desk.'
if pgrep -u bc-desk -x xfce4-session >/dev/null; then
    fail 'Η συνεδρία bc-desk είναι ήδη ενεργή. Δεν γράφτηκαν αρχεία XFCE.'
fi
chmod 0700 "$home"
install -D -m0755 bcoders-desk /usr/local/bin/bcoders-desk
install -D -m0644 bc-desktop-mirror.service /etc/systemd/system/bc-desktop-mirror.service

# Write to the desktop account's directories only with that account's own rights.
desk_file() {
    # shellcheck disable=SC2016  # Expand the positional arguments in bc-desk's shell.
    runuser -u bc-desk -- env -i HOME="$home" PATH=/usr/bin:/bin /bin/bash -eu -c '
        umask 077
        cd "$HOME"
        mkdir -p -- "$(dirname "$1")"
        cat > "$1"
        chmod "$2" "$1"
    ' bc-desk "$1" "$2"
}
desk_file .config/xfce4/xfconf/xfce-perchannel-xml/xfce4-panel.xml 0600 < xfce4-panel.xml
desk_file .config/xfce4/panel/launcher-2/bcoders.desktop 0700 < bcoders.desktop
desk_file .local/share/applications/bcoders.desktop 0700 < bcoders.desktop
desk_file Desktop/Bcoders.desktop 0700 < bcoders.desktop
desk_file .config/autostart/bcoders.desktop 0600 < bcoders-autostart.desktop
printf 'XDG_DESKTOP_DIR="%s/Desktop"\n' "$home" | desk_file .config/user-dirs.dirs 0600
for saver in xscreensaver light-locker xfce4-screensaver; do
    printf '[Desktop Entry]\nType=Application\nName=Disabled on HQ console\nHidden=true\n' |
        desk_file ".config/autostart/$saver.desktop" 0600
done

install -D -m0644 90-bcoders-hq.conf /etc/lightdm/lightdm.conf.d/90-bcoders-hq.conf
if [[ ! -e $dm ]]; then printf '%s\n' /usr/sbin/lightdm > "$dm"; fi
if [[ ! -e $aliasfile ]]; then ln -s /usr/lib/systemd/system/lightdm.service "$aliasfile"; fi
systemctl daemon-reload
systemctl enable bc-desktop-mirror.service
systemctl set-default graphical.target
printf '%s\n' 'Η κονσόλα Bcoders έχει ρυθμιστεί για την επόμενη γραφική εκκίνηση. Δεν έγινε επανεκκίνηση.'
