#!/bin/sh
# Brings the Pi up to date with master: pulls, and if anything changed since
# the last finished deploy, installs dependencies and builds. The screen
# reloads itself on a new build. Cron runs this every hour; see README.md.
set -e

# In braces so sh reads it all before git pull can change this file
{
	cd "$(dirname "$0")/.."
	export PATH=/usr/bin:/usr/local/bin:$PATH

	# The commit last built (and the service restarted for), written only once
	# everything below has succeeded. Comparing against it rather than HEAD
	# means a build that failed or was cut short, e.g. by a reboot, is retried
	# on the next run instead of being skipped because git is already current.
	marker="$(git rev-parse --git-dir)/infoscreen-deployed"
	deployed=$(cat "$marker" 2>/dev/null || true)

	git fetch -q origin master
	new=$(git rev-parse origin/master)
	if [ "$(git rev-parse HEAD)" = "$new" ] && [ "$deployed" = "$new" ]; then
		exit 0
	fi

	echo "$(date): updating ${deployed:-(no finished deploy)} -> $new"
	# npm install on the Pi rewrites the lockfile, which would stop the merge.
	# npm ci below installs from it without touching it.
	git checkout -- package-lock.json
	git merge -q --ff-only origin/master
	npm ci --no-audit --no-fund
	npm run build

	# The service reads these only when it starts. Without a known last deploy,
	# restart to be sure.
	if [ -z "$deployed" ] || ! git cat-file -e "$deployed^{commit}" 2>/dev/null ||
		git diff --name-only "$deployed" "$new" | grep -qE '^(vite\.config\.ts|server/|package(-lock)?\.json)'; then
		sudo systemctl restart infoscreen
	fi

	echo "$new" >"$marker"
	exit
}
