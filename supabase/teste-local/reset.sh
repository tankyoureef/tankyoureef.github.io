P="psql -h /tmp -p 55432 -U postgres -v ON_ERROR_STOP=1 -q"
$P -d postgres -c "drop database if exists t1" -c "create database t1" 2>&1 | grep -v NOTICE
for f in 00_stub 01_prod 02_funcs 02b_usage 03_data; do $P -d t1 -f /home/claude/mu/$f.sql || { echo FAIL $f; exit 1; }; done
