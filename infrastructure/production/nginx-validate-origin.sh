#!/bin/sh
set -eu

case "$SIMULATION_FRAME_ORIGIN" in
  "'none'"|https://simulations.nathanda95.fr)
    exit 0 ;;
  http://127.0.0.1:*)
    port=${SIMULATION_FRAME_ORIGIN#http://127.0.0.1:}
    case "$port" in
      ''|*[!0-9]*) ;;
      *) if [ "${#port}" -le 5 ] && [ "$port" -ge 1 ] && [ "$port" -le 65535 ]; then exit 0; fi ;;
    esac ;;
esac
printf '%s\n' 'Origine iframe refusée par la configuration Nginx.' >&2
exit 1
