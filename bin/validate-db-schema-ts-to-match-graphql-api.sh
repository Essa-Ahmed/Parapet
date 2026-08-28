# Validates whether generated schema.ts file is up to date with actual GraphQL API
# Renames original schema.ts file, generates a new one, compares and rolls changes back

mv apps/parapet/schema.ts apps/parapet/schema.temp.ts
yarn workspace @app/parapet maketypes
FILES_ARE_IDENTICAL="$(cmp --silent -- "apps/parapet/schema.ts" "apps/parapet/schema.temp.ts"; echo $?)"
if [[ $FILES_ARE_IDENTICAL -ne 0 ]]; then
  git diff --no-index apps/parapet/schema.temp.ts apps/parapet/schema.ts
  rm apps/parapet/schema.ts
  mv apps/parapet/schema.temp.ts apps/parapet/schema.ts
  echo "Error: Outdated schema.ts file! Please execute `maketypes` script and commit changes"
  exit 1
else
  rm apps/parapet/schema.ts
  mv apps/parapet/schema.temp.ts apps/parapet/schema.ts
  echo "schema.ts file is up to date"
fi
