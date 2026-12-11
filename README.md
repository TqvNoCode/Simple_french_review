# French Study A1–A2

Web app tĩnh ôn tập Tiếng Pháp A1–A2 (lưu tiến độ trực tiếp trên trình duyệt bằng `localStorage`).

## Chạy local

```bash
npm install
npm run dev
```

## Kiểm tra & build

```bash
npm run check:task
npm run test:e2e
```

## Deploy lên GitHub Pages

1. Đẩy code lên nhánh `main` hoặc `master` trên GitHub.
2. Vào **Settings → Pages → Build and deployment → Source** và chọn **GitHub Actions**.
3. Workflow `.github/workflows/deploy.yml` sẽ tự động kiểm tra, build `dist/` và publish web.
