# Academic Advisor: backend

Laravel 12 REST API for the Interactive Academic Advisor (المرشد الأكاديمي التفاعلي).

## Requirements

- PHP 8.2+
- Composer 2
- MySQL / MariaDB (XAMPP)

## Setup

```bash
composer install
cp .env.example .env
php artisan key:generate
# create the `academic_advisor` database, then:
php artisan migrate --seed
php artisan storage:link
php artisan serve
```

The API is served under `http://localhost:8000/api`.

## Tests

```bash
php artisan test
```
