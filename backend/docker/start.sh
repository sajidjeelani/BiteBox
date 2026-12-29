#!/usr/bin/env sh
set -e

php artisan config:clear
php artisan storage:link || true

# Run migrations safely on every container start
php artisan migrate --force

# Optionally seed once when SEED_DATABASE=true
if [ "${SEED_DATABASE:-false}" = "true" ]; then
    php artisan db:seed --force || true
fi

php artisan config:cache
php artisan route:cache

exec php artisan serve --host=0.0.0.0 --port="${PORT:-8000}"
