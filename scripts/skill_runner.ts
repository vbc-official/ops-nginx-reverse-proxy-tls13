import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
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
};

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

export function buildDetailedAuditReport(payload: Record<string, unknown>): string {
  const summary = validateSkillInput(payload);
  const lines: string[] = [
    `# Audit Report: [${SKILL_SPEC.id}] ${SKILL_SPEC.title}`,
    `- Ready: ${summary.ready}`,
    `- Readiness: ${summary.readinessPercent}%`,
    `- Missing: ${summary.missingFields.join(", ") || "None"}`,
    "",
    "## Workflow Steps",
  ];
  SKILL_SPEC.workflowSteps.forEach((step, idx) => {
    lines.push(`${idx + 1}. **${step.stepTitle}**`);
    step.actions.forEach((a) => lines.push(`   - ${a}`));
  });
  lines.push("", "## Guardrails");
  SKILL_SPEC.rules.forEach((r) => lines.push(`- ${r}`));
  return lines.join("\n");
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
