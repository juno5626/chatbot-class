#!/usr/bin/env bash
# Run on the Oracle VM after uploading the app to ~/chatbot-class
#   bash ~/chatbot-class/deploy/setup.sh
# Needs node and nginx already installed (the HVM app's setup.sh does that).
set -euo pipefail
APP_SRC="$HOME/chatbot-class"
APP_DIR=/opt/chatbot-class
DATA_DIR=/var/lib/chatbot-class
ME="$(whoami)"
echo "node $(node -v)"

# 1) App files (class data lives in $DATA_DIR, so redeploying keeps students' bots)
sudo mkdir -p "$APP_DIR" "$DATA_DIR"
sudo rm -rf "$APP_DIR/public"
sudo cp -r "$APP_SRC/server.js" "$APP_SRC/package.json" "$APP_SRC/public" "$APP_DIR/"
[ -f "$APP_SRC/secret.env" ] && sudo cp "$APP_SRC/secret.env" "$APP_DIR/secret.env"
sudo chown -R "$ME":"$ME" "$APP_DIR" "$DATA_DIR"
chmod 600 "$APP_DIR/secret.env"
rm -f "$APP_SRC/secret.env"          # keep the key in one place only

# 2) systemd service
sed "s/__USER__/$ME/" "$APP_SRC/deploy/chatbot-class.service" | sudo tee /etc/systemd/system/chatbot-class.service >/dev/null
sudo systemctl daemon-reload
sudo systemctl enable --now chatbot-class
sudo systemctl restart chatbot-class

# 3) nginx: same site file as the HVM app, with /class/ -> :3001 added
sudo cp "$APP_SRC/deploy/nginx-site.conf" /etc/nginx/sites-available/siseon-yachae
sudo ln -sf /etc/nginx/sites-available/siseon-yachae /etc/nginx/sites-enabled/siseon-yachae
sudo nginx -t
sudo systemctl reload nginx

sleep 1
curl -fsS http://127.0.0.1/class/health && echo "  <- chatbot-class OK through nginx"
curl -fsS http://127.0.0.1/health && echo "  <- HVM still OK"
