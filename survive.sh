#!/bin/bash
cd /home/z/my-project
exec > /home/z/my-project/survive.log 2>&1
while true; do
  # Start server
  npx next start -p 3000 &
  PID=$!
  echo "$(date) Started server PID=$PID"
  # Keep alive with active work
  for i in $(seq 1 300); do
    sleep 2
    if ! kill -0 $PID 2>/dev/null; then
      echo "$(date) Server died"
      break
    fi
    # Active request to prevent idle kill
    curl -s -o /dev/null http://localhost:3000/ 2>/dev/null
  done
  kill $PID 2>/dev/null
  wait $PID 2>/dev/null
  echo "$(date) Restarting..."
done
