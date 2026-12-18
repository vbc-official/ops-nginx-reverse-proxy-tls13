#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="427"
SKILL_SLUG="ops-nginx-reverse-proxy-tls13"
REPO_URL="https://github.com/vbc-official/ops-nginx-reverse-proxy-tls13.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "Tên miền và bản ghi DNS" "Tên miền chính/phụ (A/AAAA record) đã trỏ đúng về IP public của máy chủ Nginx."
  printf '  - %s: %s\n' "Địa chỉ Upstream nội bộ" "IP và cổng của ứng dụng backend (ví dụ 127.0.0.1:3000) và nhu cầu hỗ trợ WebSocket."
  printf '  - %s: %s\n' "Giới hạn kích thước & timeout" "Dung lượng upload tối đa (client_max_body_size) và thời gian xử lý API dài nhất (proxy_read_timeout)."
  printf '  - %s: %s\n' "Chính sách CSP & nhúng iframe" "Danh sách nguồn script/ảnh hợp lệ và tên miền được phép nhúng iframe (nếu có)."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Tệp cấu hình Virtual Host trong /etc/nginx/sites-available/ và liên kết symlink sang sites-enabled/."
  printf '%s\n' "2. [ ] Đoạn cấu hình dùng chung /etc/nginx/snippets/security-headers.conf và ssl-params.conf."
  printf '%s\n' "3. [ ] Kết quả nginx -t báo syntax is ok và certbot renew --dry-run thành công."
  printf '%s\n' "4. [ ] Kiểm tra HTTP/2, TLS 1.3 và đầy đủ Security Headers qua curl -I."
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac
