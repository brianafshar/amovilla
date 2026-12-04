# Amovilla

پلتفرم اموو‌یلا با معماری مستقل Django + React.

## Stack
- Backend: Django + Django REST Framework
- Database: PostgreSQL
- Frontend: React + Vite + TypeScript + Tailwind CSS + React Router + Lucide

## Run
1. `.env.example` را به `.env` کپی و مقادیر امن را تنظیم کنید.
2. اجرا: `docker compose up --build`

Frontend: http://localhost:5173  
API: http://localhost:8000/api/v1/health/  
Django admin: http://localhost:8000/admin/

ساختار جدید در `backend/` و `frontend/` قرار دارد. پیاده‌سازی درگاه پرداخت واقعی به انتخاب ارائه‌دهنده و تنظیم کلیدهای معتبر نیاز دارد؛ تا آن زمان endpoint پرداخت عمداً تراکنش واقعی انجام نمی‌دهد.
