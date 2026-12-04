# Becomer — Full-Stack Monorepo

Kimlik odaklı Atomik Alışkanlıklar & Kaizen platformunun (Spring Boot 4 + Angular 21 + PostgreSQL 16) birleşik monorepo deposu.

## Proje Yapısı

```text
becomer/
├── docker-compose.yml        # PostgreSQL + Backend + Frontend tek komutla kurulum
├── .github/workflows/        # Path-filtered Backend ve Frontend CI pipeline'ları
├── core-api-service/         # Java 21 / Spring Boot 4.1.1 / OAuth 2.1 SSO & REST API
└── core-api-fe/              # Angular 21 / Signals / Tailwind v4 / Nginx SPA
```

## Hızlı Başlangıç (Docker Compose)

1. `core-api-service/.env.example` dosyasını `core-api-service/.env` olarak kopyalayıp (yoksa) değerlerinizi düzenleyin:
   ```powershell
   copy core-api-service\.env.example core-api-service\.env
   ```
2. Tüm servisleri tek komutla ayağa kaldırın:
   ```powershell
   docker compose up --build
   ```

### Erişim Adresleri
- **Frontend (Becomer Web):** http://localhost:4200
- **Backend Swagger UI:** http://localhost:8080/swagger-ui.html
- **Actuator Health:** http://localhost:8080/actuator/health

## Yerel Geliştirme (Docker'sız / Hibrit)

- **Yalnızca PostgreSQL başlatmak için:**
  ```powershell
  docker compose up -d postgres
  ```
- **Backend (`core-api-service`):**
  ```powershell
  cd core-api-service
  .\mvnw.cmd spring-boot:run
  ```
- **Frontend (`core-api-fe`):**
  ```powershell
  cd core-api-fe
  npm install
  npm start
  ```

## Testler

- **Backend birim testleri:** `cd core-api-service && .\mvnw.cmd test "-Dtest=!CoreApiServiceApplicationTests"`
- **Backend tam doğrulama (Testcontainers + Docker gerekir):** `cd core-api-service && .\mvnw.cmd clean verify`
- **Frontend birim testleri (Vitest):** `cd core-api-fe && npm run test -- --watch=false`
