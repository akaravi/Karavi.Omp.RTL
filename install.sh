#!/usr/bin/env sh
set -eu

package_name='karavi-omp-rtl'
legacy_name='karavi-opm-rtl'
root=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)

[ -f "$root/package.json" ] || { echo "Missing package.json in $root" >&2; exit 1; }
[ -f "$root/karavi-omp-rtl.ts" ] || { echo "Missing karavi-omp-rtl.ts in $root" >&2; exit 1; }
command -v omp >/dev/null 2>&1 || {
    echo 'The `omp` command is not on PATH. Install Oh My Pi first: https://omp.sh/install' >&2
    exit 1
}

if [ ! -d "$root/node_modules/bidi-shaper" ]; then
    command -v npm >/dev/null 2>&1 || {
        echo 'node_modules is missing and npm is unavailable. Run `npm install --omit=dev`, or install from Git: omp plugin install https://github.com/akaravi/Karavi.Omp.RTL.git' >&2
        exit 1
    }
    npm install --prefix "$root" --omit=dev --no-audit --no-fund --ignore-scripts
fi

if omp plugin list --json | grep -q "\"name\": \"$legacy_name\""; then
    echo "Removing the outdated $legacy_name plugin link."
    omp plugin uninstall "$legacy_name"
fi

omp plugin install "$root"
omp config set extensionRenderers.assistantText true
omp plugin list --json | grep -q "\"name\": \"$package_name\"" || {
    echo "OMP did not report $package_name as an installed npm/link plugin." >&2
    exit 1
}

agent_dir=$(omp config path | tr -d '\r')
if [ -n "$agent_dir" ]; then
    for legacy_file in karavi-opm-rtl.ts karavi-omp-rtl.ts; do
        legacy_extension="$agent_dir/extensions/$legacy_file"
        if [ -f "$legacy_extension" ]; then
            backup="$legacy_extension.$(date +%s).bak"
            mv "$legacy_extension" "$backup"
            echo "Backed up the legacy standalone extension to $backup"
        fi
    done
fi

echo "Installed OMP plugin $package_name from $root"
echo "extensionRenderers.assistantText=$(omp config get extensionRenderers.assistantText)"
echo 'Restart OMP, then run /rtl-read or ask a Persian question.'
