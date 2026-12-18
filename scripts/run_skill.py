#!/usr/bin/env python3
"""Python runner and input validator for ops-nginx-reverse-proxy-tls13."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
  "id": "427",
  "slug": "ops-nginx-reverse-proxy-tls13",
  "title": "Cấu hình Nginx Reverse Proxy chuẩn TLS 1.3, HTTP/2 và Security Headers",
  "description": "Thiết kế và triển khai Nginx làm Reverse Proxy trước ứng dụng Node.js/Python/Go với chứng chỉ SSL Let's Encrypt, chỉ bật TLS 1.2/1.3, hỗ trợ HTTP/2, nén Gzip/Brotli và bổ sung đầy đủ HTTP Security Headers bảo vệ trình duyệt người dùng.",
  "category": "Hạ tầng Cloud, VPS, DevOps & SecOps",
  "language": "vi",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Tên miền và bản ghi DNS",
      "detail": "Tên miền chính/phụ (A/AAAA record) đã trỏ đúng về IP public của máy chủ Nginx."
    },
    {
      "field": "Địa chỉ Upstream nội bộ",
      "detail": "IP và cổng của ứng dụng backend (ví dụ 127.0.0.1:3000) và nhu cầu hỗ trợ WebSocket."
    },
    {
      "field": "Giới hạn kích thước & timeout",
      "detail": "Dung lượng upload tối đa (client_max_body_size) và thời gian xử lý API dài nhất (proxy_read_timeout)."
    },
    {
      "field": "Chính sách CSP & nhúng iframe",
      "detail": "Danh sách nguồn script/ảnh hợp lệ và tên miền được phép nhúng iframe (nếu có)."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Cài đặt Nginx và cấp chứng chỉ SSL bằng Certbot",
      "actions": [
        "Cài đặt nginx và certbot python3-certbot-nginx, đảm bảo cổng 80 và 443 đã mở trên UFW và Cloud Security Group.",
        "Chạy certbot --nginx -d example.com -d www.example.com để lấy chứng chỉ tự động gia hạn qua systemd timer."
      ]
    },
    {
      "stepTitle": "Cấu hình TLS 1.2/1.3, OCSP Stapling và HTTP/2",
      "actions": [
        "Bật listen 443 ssl http2; (hoặc http2 on; trên Nginx 1.25.1+), đặt ssl_protocols TLSv1.2 TLSv1.3; và ssl_prefer_server_ciphers off; theo chuẩn Mozilla Intermediate.",
        "Bật ssl_session_cache shared:SSL:10m; ssl_session_tickets off; và ssl_stapling on; ssl_stapling_verify on; để tăng tốc bắt tay TLS."
      ]
    },
    {
      "stepTitle": "Thiết lập Reverse Proxy và chuyển tiếp Header chuẩn",
      "actions": [
        "Cấu hình proxy_pass http://127.0.0.1:3000; kèm proxy_http_version 1.1; và các header Upgrade, Connection, Host, X-Real-IP, X-Forwarded-For, X-Forwarded-Proto.",
        "Thiết lập client_max_body_size phù hợp (ví dụ 20M) và proxy_read_timeout 60s để tránh lỗi 413 Request Entity Too Large hoặc 504 Gateway Timeout."
      ]
    },
    {
      "stepTitle": "Bổ sung HTTP Security Headers và ẩn phiên bản Nginx",
      "actions": [
        "Đặt server_tokens off; trong khối http {} để ẩn số phiên bản Nginx khỏi header Server và trang lỗi.",
        "Thêm Strict-Transport-Security, X-Frame-Options SAMEORIGIN, X-Content-Type-Options nosniff, Referrer-Policy strict-origin-when-cross-origin và Content-Security-Policy phù hợp."
      ]
    },
    {
      "stepTitle": "Kiểm thử cú pháp, tải lại và đánh giá bảo mật",
      "actions": [
        "Chạy nginx -t để kiểm tra lỗi cú pháp, sau đó systemctl reload nginx.",
        "Kiểm tra chứng chỉ, HTTP/2 và header thực tế bằng curl -I https://example.com và xác nhận certbot renew --dry-run thành công."
      ]
    }
  ],
  "rules": [
    "Quy tắc Kế thừa add_header trong Nginx: nếu một khối location {} có bất kỳ lệnh add_header nào, nó sẽ ghi đè toàn bộ add_header ở khối server {}; phải gom Security Headers vào một snippet include chung.",
    "Chuyển hướng HTTP sang HTTPS bắt buộc trả mã 301 Permanent Redirect và giữ nguyên $request_uri.",
    "Không bật HSTS preload khi chưa chắc chắn toàn bộ subdomain đều hỗ trợ HTTPS."
  ],
  "pitfalls": [
    "Quên truyền X-Forwarded-Proto $scheme khiến ứng dụng backend tưởng kết nối là HTTP và tạo link redirect hoặc cookie Secure bị sai.",
    "Thiếu Upgrade và Connection headers trong location / làm kết nối WebSocket (Socket.IO, Next.js HMR) bị đứt liên tục.",
    "Đặt add_header trong server {} nhưng lại thêm add_header Cache-Control trong location /static/ làm mất hết Security Headers ở các file tĩnh."
  ],
  "checklist": [
    "Tệp cấu hình Virtual Host trong /etc/nginx/sites-available/ và liên kết symlink sang sites-enabled/.",
    "Đoạn cấu hình dùng chung /etc/nginx/snippets/security-headers.conf và ssl-params.conf.",
    "Kết quả nginx -t báo syntax is ok và certbot renew --dry-run thành công.",
    "Kiểm tra HTTP/2, TLS 1.3 và đầy đủ Security Headers qua curl -I."
  ]
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
