#!/bin/bash
cd /home/z/my-project
while true; do
  npx next start -p 3000 > dev.log 2>&1 &
  SERVER_PID=$!
  # Keep shell alive with active work
  for i in $(seq 1 60); do
    sleep 3
    if ! kill -0 $SERVER_PID 2>/dev/null; then
      break
    fi
  done
  kill $SERVER_PID 2>/dev/null
done
