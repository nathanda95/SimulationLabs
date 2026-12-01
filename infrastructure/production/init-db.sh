#!/bin/sh
set -eu

# The application owns its database and schema without cluster-admin privileges.
if ! psql --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" --no-psqlrc \
    --set ON_ERROR_STOP=1 >/dev/null 2>&1 <<'SQL'
\getenv app_password SIMULATION_DB_PASSWORD
CREATE ROLE simulation_academy LOGIN PASSWORD :'app_password';
ALTER DATABASE simulation_academy OWNER TO simulation_academy;
REVOKE CONNECT ON DATABASE simulation_academy FROM PUBLIC;
SQL
then
  printf '%s\n' 'Initialisation du rôle applicatif PostgreSQL impossible.' >&2
  exit 1
fi
