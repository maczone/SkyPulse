#!/bin/bash
# Keep-alive dev server wrapper
cd /home/z/my-project
while true; do
  echo "[$(date)] Starting dev server..." >> dev-keepalive.log
  npx next dev -p 3000 2>&1 | tee -a dev-keepalive.log
  EXIT_CODE=$?
  echo "[$(date)] Dev server exited with code $EXIT_CODE, restarting in 3s..." >> dev-keepalive.log
  sleep 3
done
