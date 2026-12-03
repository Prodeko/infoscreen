#!/bin/sh
# Edits the .env on the infoscreen Pi from this computer, then restarts the
# service so the proxy reads it (see README.md).
#
#   scripts/pi-env.sh                  open the Pi's .env in nano
#   scripts/pi-env.sh KEY [KEY ...]    copy these lines from this .env
#
# Copying replaces the keys' old lines on the Pi and leaves the rest of the
# file alone; the previous file is kept as .env.bak. The values travel over
# ssh's stdin, never on a command line.
#
# INFOSCREEN_HOST is the ssh host (default: the `infoscreen` alias in
# ~/.ssh/config). One ssh connection is shared by every step, so a password
# is asked once, plus sudo's for the restart.
set -eu

cd "$(dirname "$0")/.."

HOST=${INFOSCREEN_HOST:-infoscreen}
REMOTE_ENV='infoscreen/.env' # relative to the pi user's home

for key in "$@"; do
	case $key in
	*[!A-Z0-9_]* | '')
		echo "Not a key name: $key (use e.g. SPOTIFY_CLIENT_ID)" >&2
		exit 1
		;;
	esac
	if ! grep -q "^$key=" .env 2>/dev/null; then
		echo "$key is not in this computer's .env" >&2
		exit 1
	fi
done

control=$(mktemp -u "${TMPDIR:-/tmp}/pi-env.XXXXXX")
ssh_pi() {
	ssh -o ControlMaster=auto -o "ControlPath=$control" -o ControlPersist=60 "$@"
}
trap 'ssh -o "ControlPath=$control" -O exit "$HOST" 2>/dev/null || true' EXIT

if [ $# -eq 0 ]; then
	ssh_pi -t "$HOST" "cp $REMOTE_ENV $REMOTE_ENV.bak 2>/dev/null; nano $REMOTE_ENV"
else
	pattern=$(printf '%s|' "$@")
	pattern="^(${pattern%|})="
	# The last line wins when a key is in this .env twice, as in the proxy
	for key in "$@"; do
		grep "^$key=" .env | tail -n 1
	done | ssh_pi "$HOST" "
		set -e
		umask 077
		touch $REMOTE_ENV
		cp $REMOTE_ENV $REMOTE_ENV.bak
		new=\$(mktemp)
		{ grep -v -E '$pattern' $REMOTE_ENV || true; cat; } > \"\$new\"
		mv \"\$new\" $REMOTE_ENV
	"
	echo "Copied to the Pi: $*"
fi

echo 'Restarting the infoscreen service'
ssh_pi -t "$HOST" 'sudo systemctl restart infoscreen'
