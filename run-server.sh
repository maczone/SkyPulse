#!/bin/bash
cd /home/z/my-project
while true; do
  npx next start -p 3000 >> /home/z/my-project/dev.log 2>&1 &
  PID=$!
  # Ping every 2 seconds, restart if dead
  for i in $(seq 1 150); do
    sleep 2
    if ! kill -0 $PID 2>/dev/null; then
      echo "Server died, restarting..." >> /home/z/my-project/dev.log
      break
    fi
    curl -s -o /dev/null http://localhost:3000/ 2>/dev/null
  done
  kill $PID 2>/dev/null
  wait $PID 2>/dev/null
  sleep 1
done
