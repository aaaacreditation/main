#!/bin/sh
# Turn on Resend for the emails the website sends to applicants (the membership
# thank-you with the Stripe payment link, lib/mailer.ts sendApplicantMail).
# Without it those emails go out through the lead-notification mailbox.
#
# First, in Resend (resend.com):
#   1. Domains -> Add domain -> aaa-accreditation.org, then add the DNS records
#      it lists in Cloudflare (DNS only, not proxied) and wait for "Verified".
#   2. API Keys -> Create API key, permission "Sending access".
#
# Then run this yourself, in the Terminal app (the key is typed hidden and goes
# straight to the server; never paste it into a chat):
#
#   cd ~/projects/Clients/AAA/newwebsiteaaa && sh deploy/set-resend.sh
#
# It writes RESEND_API_KEY and RESEND_FROM into the server's
# deploy/.env.production (other lines untouched, file stays 600), restarts the
# app and sends one test email to the address you give.
set -eu

HOST="${PREVIEW_HOST:-root@94.72.110.40}"
KEY="${PREVIEW_KEY:-$HOME/.ssh/aaa}"
SSH="ssh -i $KEY -o IdentitiesOnly=yes -o BatchMode=yes"

printf 'Resend API key, starts with re_ (typing is hidden): ' >&2
stty -echo 2>/dev/null || true
IFS= read -r api_key
stty echo 2>/dev/null || true
printf '\n' >&2
printf 'Send from this address [info@aaa-accreditation.org]: ' >&2
IFS= read -r from
from="${from:-info@aaa-accreditation.org}"
printf 'Send a test email to: ' >&2
IFS= read -r test_to

case "$api_key" in re_*) ;; *) echo "That is not a Resend API key (they start with re_)." >&2; exit 1 ;; esac
for a in "$from" "$test_to"; do
  printf '%s' "$a" | grep -Eq '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+$' || { echo "Not an email address: $a" >&2; exit 1; }
done

# The values travel on stdin (never on a command line); this program, sent
# base64-encoded as an argument, writes them into the env file.
PROG=$(base64 <<'PY' | tr -d '\n'
import os, sys
path = sys.argv[1]
keys = ["RESEND_API_KEY", "RESEND_FROM"]
vals = [sys.stdin.readline().strip() for _ in keys]
for k, v in zip(keys, vals):
    if "'" in v or "\n" in v:
        sys.exit(f"{k} contains a character this settings file cannot store.")
new = {k: f"{k}='{v}'" for k, v in zip(keys, vals)}
out, seen = [], set()
for line in open(path).read().splitlines():
    k = line.split("=", 1)[0]
    if k in new:
        out.append(new[k])
        seen.add(k)
    else:
        out.append(line)
out += [new[k] for k in keys if k not in seen]
tmp = path + ".tmp"
fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
with os.fdopen(fd, "w") as f:
    f.write("\n".join(out) + "\n")
os.replace(tmp, path)
print("    settings saved")
PY
)

echo "==> Saving the settings on the server"
printf '%s\n%s\n' "$api_key" "American Accreditation Association <$from>" |
  $SSH "$HOST" "cd /opt/aaa-web/app && echo $PROG | base64 -d > /root/.aaa-set-resend.py && python3 /root/.aaa-set-resend.py deploy/.env.production; s=\$?; rm -f /root/.aaa-set-resend.py; exit \$s"
unset api_key

echo "==> Restarting the app and sending a test email"
$SSH "$HOST" "TEST_TO='$test_to' sh -s" <<'REMOTE'
set -eu
cd /opt/aaa-web/app
C="docker compose -f docker-compose.prod.yml"
$C up -d --no-build app >/dev/null 2>&1
i=0
until [ "$(docker inspect --format '{{.State.Health.Status}}' aaa-web-app-1)" = healthy ]; do
  i=$((i + 1)); [ "$i" -gt 60 ] && { echo "app not healthy"; $C logs --tail=40 app; exit 1; }
  sleep 3
done
echo "    app restarted"

# Inside the app container, with the key from its environment (never printed).
$C exec -T -e TEST_TO="$TEST_TO" app node -e '
(async () => {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.RESEND_FROM, to: [process.env.TEST_TO], subject: "AAA website: Resend is connected",
      text: "This is a test from the AAA website. Membership applicants now get their thank-you and payment email through Resend." }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    console.log(`==> Resend did NOT accept the email (HTTP ${r.status}): ${j.message ?? "no details"}`);
    console.log("    Until this is fixed, applicant emails keep going out through the lead-notification mailbox.");
    process.exit(1);
  }
  console.log(`==> OK: Resend accepted the test email to ${process.env.TEST_TO}. Check that inbox (and spam).`);
})().catch((err) => { console.log(`==> Could not reach Resend: ${err.message}`); process.exit(1); });
'
REMOTE
