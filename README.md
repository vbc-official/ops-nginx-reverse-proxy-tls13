# Cấu hình Nginx Reverse Proxy chuẩn TLS 1.3, HTTP/2 và Security Headers

> **Nhóm chuyên môn:** Hạ tầng Cloud, VPS, DevOps & SecOps | **Kho độc lập:** `vbc-official/ops-nginx-reverse-proxy-tls13` | **Giấy phép:** MIT

Thiết kế và triển khai Nginx làm Reverse Proxy trước ứng dụng Node.js/Python/Go với chứng chỉ SSL Let's Encrypt, chỉ bật TLS 1.2/1.3, hỗ trợ HTTP/2, nén Gzip/Brotli và bổ sung đầy đủ HTTP Security Headers bảo vệ trình duyệt người dùng.

---

## 1. Chức năng cốt lõi của Skill

Skill này giúp AI Agent và người dùng thực hiện trọn vẹn nghiệp vụ **Cấu hình Nginx Reverse Proxy chuẩn TLS 1.3, HTTP/2 và Security Headers** theo quy trình chuẩn hóa:
1. **Kiểm tra & thu thập đủ đầu vào bắt buộc:** Tự động rà soát 4 trường dữ liệu đầu vào trước khi xử lý.
2. **Thực thi theo quy trình 5 bước chuẩn:** Dẫn dắt từng bước từ phân tích điều kiện, áp dụng căn cứ pháp lý đến hoàn thiện hồ sơ/kết quả đầu ra.
3. **Kiểm soát rủi ro & nghiệm thu:** Áp dụng các quy tắc kiểm soát bắt buộc, cảnh báo lỗi thường gặp và xuất checklist nghiệm thu 4 điểm.

## 2. Khi nào kích hoạt & Câu lệnh gọi mẫu

- Đưa ứng dụng web hoặc API chạy ở cổng nội bộ (ví dụ localhost:3000) ra Internet qua tên miền HTTPS chính thức.
- Cần nâng cấp điểm bảo mật SSL Labs lên hạng A/A+ và khắc phục cảnh báo thiếu Security Headers từ công cụ quét lỗ hổng.
- Cần tối ưu truyền tải WebSocket, upload file lớn hoặc cấu hình timeout hợp lý giữa Nginx và backend.

**Ví dụ câu lệnh gọi AI Agent (Prompt mẫu):**
- *"Áp dụng skill `ops-nginx-reverse-proxy-tls13` để thực hiện: Cấu hình Nginx Reverse Proxy chuẩn TLS 1.3, HTTP/2 và Security Headers."*
- *"Kiểm tra dữ liệu đầu vào và lập checklist nghiệm thu cho nghiệp vụ Cấu hình Nginx Reverse Proxy chuẩn TLS 1.3, HTTP/2 và Security Headers."*
- *"Hướng dẫn chi tiết từng bước và cảnh báo lỗi thường gặp khi làm Cấu hình Nginx Reverse Proxy chuẩn TLS 1.3, HTTP/2 và Security Headers."*

## 3. Căn cứ pháp lý & Chuẩn nghiệp vụ

- Mozilla SSL Configuration Generator (Intermediate Profile) về danh sách cipher suite và giao thức TLS an toàn.
- OWASP Secure Headers Project về bộ HTTP Security Headers (HSTS, X-Content-Type-Options, X-Frame-Options, CSP, Referrer-Policy).
- RFC 8446 (TLS 1.3) và RFC 9113 (HTTP/2) cho tối ưu kết nối bảo mật hiện đại.

## 4. Dữ liệu đầu vào cần chuẩn bị

| Trường dữ liệu | Mô tả & Yêu cầu cụ thể |
| :--- | :--- |
| **Tên miền và bản ghi DNS** | Tên miền chính/phụ (A/AAAA record) đã trỏ đúng về IP public của máy chủ Nginx. |
| **Địa chỉ Upstream nội bộ** | IP và cổng của ứng dụng backend (ví dụ 127.0.0.1:3000) và nhu cầu hỗ trợ WebSocket. |
| **Giới hạn kích thước & timeout** | Dung lượng upload tối đa (client_max_body_size) và thời gian xử lý API dài nhất (proxy_read_timeout). |
| **Chính sách CSP & nhúng iframe** | Danh sách nguồn script/ảnh hợp lệ và tên miền được phép nhúng iframe (nếu có). |

**Mẫu JSON đầu vào (`input.json`):**
```json
{
  "Tên miền và bản ghi DNS": "<Tên miền chính/phụ (A/AAAA record) đã trỏ đúng v>",
  "Địa chỉ Upstream nội bộ": "<IP và cổng của ứng dụng backend (ví dụ 127.0.0.1>",
  "Giới hạn kích thước & timeout": "<Dung lượng upload tối đa (client_max_body_size) >",
  "Chính sách CSP & nhúng iframe": "<Danh sách nguồn script/ảnh hợp lệ và tên miền đư>"
}
```

## 5. Quy trình thực hiện chi tiết từng bước

### Bước 1: Cài đặt Nginx và cấp chứng chỉ SSL bằng Certbot
  - Cài đặt nginx và certbot python3-certbot-nginx, đảm bảo cổng 80 và 443 đã mở trên UFW và Cloud Security Group.
  - Chạy certbot --nginx -d example.com -d www.example.com để lấy chứng chỉ tự động gia hạn qua systemd timer.

### Bước 2: Cấu hình TLS 1.2/1.3, OCSP Stapling và HTTP/2
  - Bật listen 443 ssl http2; (hoặc http2 on; trên Nginx 1.25.1+), đặt ssl_protocols TLSv1.2 TLSv1.3; và ssl_prefer_server_ciphers off; theo chuẩn Mozilla Intermediate.
  - Bật ssl_session_cache shared:SSL:10m; ssl_session_tickets off; và ssl_stapling on; ssl_stapling_verify on; để tăng tốc bắt tay TLS.

### Bước 3: Thiết lập Reverse Proxy và chuyển tiếp Header chuẩn
  - Cấu hình proxy_pass http://127.0.0.1:3000; kèm proxy_http_version 1.1; và các header Upgrade, Connection, Host, X-Real-IP, X-Forwarded-For, X-Forwarded-Proto.
  - Thiết lập client_max_body_size phù hợp (ví dụ 20M) và proxy_read_timeout 60s để tránh lỗi 413 Request Entity Too Large hoặc 504 Gateway Timeout.

### Bước 4: Bổ sung HTTP Security Headers và ẩn phiên bản Nginx
  - Đặt server_tokens off; trong khối http {} để ẩn số phiên bản Nginx khỏi header Server và trang lỗi.
  - Thêm Strict-Transport-Security, X-Frame-Options SAMEORIGIN, X-Content-Type-Options nosniff, Referrer-Policy strict-origin-when-cross-origin và Content-Security-Policy phù hợp.

### Bước 5: Kiểm thử cú pháp, tải lại và đánh giá bảo mật
  - Chạy nginx -t để kiểm tra lỗi cú pháp, sau đó systemctl reload nginx.
  - Kiểm tra chứng chỉ, HTTP/2 và header thực tế bằng curl -I https://example.com và xác nhận certbot renew --dry-run thành công.

## 6. Công thức, Định mức & Quy tắc kiểm soát

- Quy tắc Kế thừa add_header trong Nginx: nếu một khối location {} có bất kỳ lệnh add_header nào, nó sẽ ghi đè toàn bộ add_header ở khối server {}; phải gom Security Headers vào một snippet include chung.
- Chuyển hướng HTTP sang HTTPS bắt buộc trả mã 301 Permanent Redirect và giữ nguyên $request_uri.
- Không bật HSTS preload khi chưa chắc chắn toàn bộ subdomain đều hỗ trợ HTTPS.

## 7. Lỗi thường gặp & Checklist nghiệm thu

### Lỗi thực tế cần tránh
- [!] Quên truyền X-Forwarded-Proto $scheme khiến ứng dụng backend tưởng kết nối là HTTP và tạo link redirect hoặc cookie Secure bị sai.
- [!] Thiếu Upgrade và Connection headers trong location / làm kết nối WebSocket (Socket.IO, Next.js HMR) bị đứt liên tục.
- [!] Đặt add_header trong server {} nhưng lại thêm add_header Cache-Control trong location /static/ làm mất hết Security Headers ở các file tĩnh.

### Checklist đầu ra bắt buộc
- [ ] Tệp cấu hình Virtual Host trong /etc/nginx/sites-available/ và liên kết symlink sang sites-enabled/.
- [ ] Đoạn cấu hình dùng chung /etc/nginx/snippets/security-headers.conf và ssl-params.conf.
- [ ] Kết quả nginx -t báo syntax is ok và certbot renew --dry-run thành công.
- [ ] Kiểm tra HTTP/2, TLS 1.3 và đầy đủ Security Headers qua curl -I.

## 8. Hướng dẫn Cài đặt & Cấu trúc Kho

### Cài đặt trực tiếp vào dự án / công cụ AI
```bash
git clone https://github.com/vbc-official/ops-nginx-reverse-proxy-tls13.git
```

- **Antigravity Plugin:** chép thư mục này vào `%USERPROFILE%\.gemini\config\plugins\ops-nginx-reverse-proxy-tls13` (Windows) hoặc `~/.gemini/config/plugins/ops-nginx-reverse-proxy-tls13` (macOS/Linux).
- **Standalone Skill (Antigravity / Claude Code / Codex / Cursor / Gemini CLI):** chép `skills/ops-nginx-reverse-proxy-tls13/` vào `.agents/skills/ops-nginx-reverse-proxy-tls13` hoặc `.claude/skills/ops-nginx-reverse-proxy-tls13`.

### Cấu trúc tệp trong Repository
```text
ops-nginx-reverse-proxy-tls13/
├── SKILL.md                              # Hướng dẫn chuẩn cho AI Agent (YAML + 6 mục)
├── skills/ops-nginx-reverse-proxy-tls13/SKILL.md         # Bản tương thích Plugin/Agents
├── plugin.json                           # Metadata Antigravity Plugin
├── README.md                             # Tài liệu hướng dẫn đầy đủ
└── assets/icon.svg
```

## Giấy phép

MIT License - Copyright (c) 2026 Vietnam Enterprise Community Development Co., Ltd. (VBC).
