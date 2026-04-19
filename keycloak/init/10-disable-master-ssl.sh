#!/usr/bin/env bash
set -euo pipefail

(
  for _ in $(seq 1 120); do
    if /opt/bitnami/keycloak/bin/kcadm.sh config credentials \
      --config /tmp/kcadm-master.config \
      --server http://localhost:8080 \
      --realm master \
      --user "${KC_BOOTSTRAP_ADMIN_USERNAME:-admin}" \
      --password "${KC_BOOTSTRAP_ADMIN_PASSWORD:-admin123}" >/dev/null 2>&1; then
      /opt/bitnami/keycloak/bin/kcadm.sh update realms/master \
        --config /tmp/kcadm-master.config \
        -s sslRequired=none \
        -s "browserSecurityHeaders.contentSecurityPolicy=" \
        -s "browserSecurityHeaders.contentSecurityPolicyReportOnly=" \
        -s "browserSecurityHeaders.xContentTypeOptions=nosniff" \
        -s "browserSecurityHeaders.referrerPolicy=no-referrer" \
        -s "browserSecurityHeaders.xRobotsTag=none" \
        -s "browserSecurityHeaders.xFrameOptions=SAMEORIGIN" \
        -s "browserSecurityHeaders.xXSSProtection=1; mode=block" \
        -s "browserSecurityHeaders.strictTransportSecurity=max-age=31536000; includeSubDomains" >/dev/null 2>&1 || true
      rm -f /tmp/kcadm-master.config
      exit 0
    fi

    sleep 2
  done
) &
