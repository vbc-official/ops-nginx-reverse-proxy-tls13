<#
.SYNOPSIS
PowerShell runner for standalone skill repository ops-nginx-reverse-proxy-tls13.
#>
[CmdletBinding()]
param(
    [ValidateSet('Info', 'Checklist', 'Template', 'Validate', 'InstallLocal')]
    [string]$Mode = 'Info',
    [string]$Path = '',
    [string]$TargetDir = '.agents/skills/ops-nginx-reverse-proxy-tls13'
)

$ErrorActionPreference = 'Stop'
$SkillId = '427'
$SkillSlug = 'ops-nginx-reverse-proxy-tls13'
$RepoUrl = 'https://github.com/vbc-official/ops-nginx-reverse-proxy-tls13.git'

$RequiredInputs = @(
    @{ Field = 'Tên miền và bản ghi DNS'; Detail = 'Tên miền chính/phụ (A/AAAA record) đã trỏ đúng về IP public của máy chủ Nginx.' },
    @{ Field = 'Địa chỉ Upstream nội bộ'; Detail = 'IP và cổng của ứng dụng backend (ví dụ 127.0.0.1:3000) và nhu cầu hỗ trợ WebSocket.' },
    @{ Field = 'Giới hạn kích thước & timeout'; Detail = 'Dung lượng upload tối đa (client_max_body_size) và thời gian xử lý API dài nhất (proxy_read_timeout).' },
    @{ Field = 'Chính sách CSP & nhúng iframe'; Detail = 'Danh sách nguồn script/ảnh hợp lệ và tên miền được phép nhúng iframe (nếu có).' }
)
$Checklist = @(
    'Tệp cấu hình Virtual Host trong /etc/nginx/sites-available/ và liên kết symlink sang sites-enabled/.',
    'Đoạn cấu hình dùng chung /etc/nginx/snippets/security-headers.conf và ssl-params.conf.',
    'Kết quả nginx -t báo syntax is ok và certbot renew --dry-run thành công.',
    'Kiểm tra HTTP/2, TLS 1.3 và đầy đủ Security Headers qua curl -I.'
)

switch ($Mode) {
    'Info' {
        [PSCustomObject]@{
            Id = $SkillId
            Slug = $SkillSlug
            Title = 'Cấu hình Nginx Reverse Proxy chuẩn TLS 1.3, HTTP/2 và Security Headers'
            Category = 'Hạ tầng Cloud, VPS, DevOps & SecOps'
            RequiredInputs = $RequiredInputs.Count
            ChecklistItems = $Checklist.Count
            CloneCommand = "git clone $RepoUrl $TargetDir"
        } | Format-List
    }
    'Checklist' {
        for ($i = 0; $i -lt $Checklist.Count; $i++) {
            Write-Output ("{0}. [ ] {1}" -f ($i + 1), $Checklist[$i])
        }
    }
    'Template' {
        $outPath = if ($Path) { $Path } else { "$SkillSlug-input.json" }
        $tpl = [ordered]@{}
        foreach ($item in $RequiredInputs) { $tpl[$item.Field] = '' }
        $tpl | ConvertTo-Json -Depth 4 | Set-Content -Path $outPath -Encoding UTF8
        Write-Output "Created template at $outPath"
    }
    'Validate' {
        if (-not $Path -or -not (Test-Path $Path)) { throw "Provide an existing JSON file via -Path." }
        $payload = Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json
        $missing = @()
        $present = @()
        foreach ($item in $RequiredInputs) {
            $f = $item.Field
            $val = $payload.$f
            if ($null -eq $val -or [string]::IsNullOrWhiteSpace([string]$val)) { $missing += $f } else { $present += $f }
        }
        [PSCustomObject]@{ Skill = $SkillSlug; Ready = ($missing.Count -eq 0); Present = $present; Missing = $missing } | ConvertTo-Json -Depth 4
        if ($missing.Count -gt 0) { exit 2 }
    }
    'InstallLocal' {
        git clone $RepoUrl $TargetDir
    }
}
