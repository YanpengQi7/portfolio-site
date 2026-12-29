---
title: Which Python Clients Wait Forever by Default?
subtitle: I pointed 17 libraries at a server that never answers. Most were still waiting when I gave up.
date: 2026-12-28
readingTime: 3 min read
tags:
  - Python
  - Reliability
  - SRE
  - Open Source
featured: true
---

Many Python developers know that `requests.get(url)` has no timeout. I wanted to know what else has none.

So I called 17 libraries with their default settings, against a server that accepts the connection and then says nothing. I gave each call 330 seconds.

## Still waiting

"Connect" means the server was silent from the start. "Query" means I froze it after the client had connected.

| Client | Stuck on | What fixed it |
| --- | --- | --- |
| requests 2.34.2 | `get()` | `timeout` |
| psycopg2 2.9.13 | connect, query | `connect_timeout`, connecting only |
| psycopg 3.3.11 | query | no setting |
| asyncpg 0.32.0 | query | `command_timeout` |
| pg8000 1.31.8 | connect, query | `timeout` |
| PyMySQL 1.2.4 | connect, query | `read_timeout` |
| mysqlclient 2.3.2 | connect, query | `connect_timeout` and `read_timeout` |
| mysql-connector-python 26.10.0 | connect, query | `connection_timeout` and `read_timeout` |
| aiomysql 0.3.2 | connect, query | no setting |
| redis-py 7.4.1 | connect, query | `socket_timeout` |
| pymongo 4.20.3 | query, if the server still answers health checks | `timeoutMS` |
| pymemcache 4.0.0 | `get()` | `timeout` |
| `urllib.request`, `http.client`, `smtplib`, `ftplib`, `imaplib` | first reply | `timeout` |

SQLAlchemy adds no timeout of its own, so you get whatever the driver does.

httpx gave up after 5 seconds, paramiko after 15, redis-py 8.2.1 after 60, and aiohttp after 5 minutes.

A server that is down gives you an error. A frozen one gives you nothing: its operating system still accepts connections, and your call never returns.

## Four things I didn't expect

**A timeout can remove a timeout.** aiohttp stops after 5 minutes by default. I passed `ClientTimeout(connect=2)` to be stricter, and it was still waiting after 330 seconds. If you create your own `ClientTimeout`, set `total` or `sock_read`.

**Retries multiply your number.** With `socket_timeout=2`, redis-py 8.2.1 took 27 seconds to fail.

**psycopg has no setting for this.** I froze PostgreSQL and set `connect_timeout`, `statement_timeout`, `tcp_user_timeout` and keepalives. The query still hung. The server is what enforces `statement_timeout`, and the server was frozen.

**Airflow's sensor timeout doesn't stop a stuck check.** I set it to 10 seconds. After 60, an FTPS sensor and an IMAP sensor were both still in their first check. I opened [a pull request](https://github.com/apache/airflow/pull/80116) that adds a timeout option to the FTP hooks. It's waiting for review.

## Check your own code

I wrote [flake8-tmo](https://github.com/YanpengQi7/flake8-tmo) to find these calls:

```bash
uvx flake8-tmo .
```

It misses some. If the address comes from a variable, as in `redis.from_url(settings.REDIS_URL)`, it stays quiet unless you turn on `TMO902`. It skips requests and httpx, because Ruff's `S113` covers them.

I ran this in December 2026 on Python 3.13, on one Linux machine. PostgreSQL, MariaDB and Redis were real servers that I paused. MongoDB was a small fake. Most of the [test scripts](https://github.com/YanpengQi7/flake8-tmo/tree/main/evidence) are in the repository. If you get different numbers, [tell me](https://github.com/YanpengQi7/flake8-tmo/issues).

I used Claude Code to build the tool, run the tests and draft this post.
