#!/usr/bin/env bash
# Ամբողջ ստուգումը մեկ հրամանով, կարճ ելքով (տոկեններ խնայելու համար)։
# Աշխատեցնել՝ bash scripts/check.sh
# Ինքն է տեղադրում կախվածությունները, ստեղծում տիպերը և build-ը, հետո՝ թեստեր և tsc։
# Հաջողության դեպքում տպում է մեկ տող, սխալի դեպքում՝ միայն սխալի վերջին տողերը։
set -u
cd "$(dirname "$0")/.."
log="$(mktemp)"
trap 'rm -f "$log" "$log.eslint"' EXIT

step() {
  local name="$1"; shift
  if ! "$@" >"$log" 2>&1; then
    echo "✗ $name — սխալ (վերջին 40 տողը):"
    tail -n 40 "$log"
    exit 1
  fi
}

if [ ! -d node_modules ] || [ pnpm-lock.yaml -nt node_modules/.modules.yaml ]; then
  step "կախվածություններ" pnpm install --frozen-lockfile --reporter=silent
fi
step "տիպերի ստեղծում" npx react-router typegen
step "build" pnpm build

# Թեստեր՝ «dot» ելքով. ձախողված թեստերի մանրամասները տպվում են վերջում։
if ! npx tsx --test --test-reporter=dot tests/*.test.ts >"$log" 2>&1; then
  echo "✗ թեստեր — ձախողվեցին:"
  grep -v '^[.X]*$' "$log" | head -n 80
  exit 1
fi

if ! npx tsc -b >"$log" 2>&1; then
  echo "✗ tsc — $(grep -c 'error TS' "$log") սխալ (առաջին 40-ը):"
  head -n 40 "$log"
  exit 1
fi

# Նույնը, ինչ CI-ի «QA review»-ը. bridge-ի և թեստերի tsconfig-ները (առանց սրա տեղում կանաչ էր, CI-ում՝ կարմիր)։
if ! pnpm -s lint >"$log" 2>&1; then
  echo "✗ lint — $(grep -c 'error TS' "$log") սխալ (առաջին 40-ը):"
  head -n 40 "$log"
  exit 1
fi

# Քարտեզ. նոր ֆայլերը, որոնք դեռ բացատրություն չունեն docs/architecture/file-notes.md-ում (չի ձախողում)։
node scripts/build-file-map.mjs --check || true

# React hooks-ի կանոնները (ESLint, eslint.config.js)՝ միայն զգուշացում. կարմրում է միայն, եթե ESLint-ը ինքը չաշխատեց։
if ! npx eslint app -f json -o "$log.eslint" >/dev/null 2>"$log"; then
  echo "✗ eslint — սխալ:"
  npx eslint app 2>&1 | tail -n 40
  exit 1
fi
hooks="$(node -e 'let n=0;for(const f of JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")))n+=f.warningCount;console.log(n)' "$log.eslint")"
[ "$hooks" != "0" ] && echo "⚠ react-hooks. $hooks զգուշացում (մանրամասն՝ pnpm lint:hooks)"

echo "✓ build, թեստեր, tsc, lint — ամեն ինչ կարգին է"

# Ինչ է անում այս ֆայլը. ամբողջ ստուգումը մեկ հրամանով (կախվածություններ, build, թեստեր, tsc, lint, ESLint-ի զգուշացումներ)։
# Աշխատեցնում են AI չատերը ամեն փոփոխությունից հետո (CLAUDE.md «How changes travel»)։
