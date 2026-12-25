---
title: I Froze the Database Under Eight AI Apps. Five Couldn't Shut Down.
subtitle: The ones that did exit shared one thing, a time limit in the right place.
date: 2027-01-05
readingTime: 6 min read
tags:
  - AI Infrastructure
  - Reliability
  - Open Source
featured: true
---

I sent one chat message through an AI gateway, paused its database, and asked the gateway to stop. Normally that takes a tenth of a second. This time it used up the full three minutes that the project's own setup allows, and Docker killed it.

The gateway is [new-api](https://github.com/QuantumNous/new-api), and it is not a careless project. Its shutdown code had a time limit on almost every step. One step had none.

I'm an SRE. I ran the same kind of test on eight popular open-source AI apps that teams host themselves. In five of them, at least one process was still running four minutes after it was told to stop.

## Down is easy, silent is hard

Most outage tests stop the database. The connection breaks, the app gets an error, and the error handling runs.

A frozen database is different. The machine hangs, or the network drops packets without telling anyone. The connection still looks open, and the reply never comes. No error means no error handling.

Shutdown is where this hurts most. A stopping app saves its last data and closes its connections, and each step waits for an answer.

## The results

I put a small proxy in front of each database that can stop passing data while it keeps connections open. I sent the app some work, froze its main database, sent `SIGTERM`, and measured the time. Each case ran at least twice, next to a normal shutdown for comparison. When an app did not stop, I ran a longer test to see if it was only slow.

The main database is PostgreSQL, except for LibreChat (MongoDB) and RAGFlow (MySQL).

| App | Normal | Main database frozen |
| --- | --- | --- |
| new-api 1.0.0-rc.53 | 0.2 s | still running after 7 min |
| Open WebUI 0.14.3 | 0.4 s | still running after 5.5 min |
| Langfuse 4.104.0, worker | 28 s | still running after 4 min |
| Dify 1.21.1, worker | 4 to 6 s | still running after 4 min |
| LobeHub 2.3.11 | 0.2 s | still running after 4 min |
| LibreChat 0.8.9 | 0.2 s | **exits after 60 s** |
| RAGFlow 1.1.0 | 0.2 s | **exits after 30 s** |
| Dify 1.21.1, web server | 3 s | **exits after 30 s** |

Work in progress matters. With nothing running, the Langfuse and Dify workers stopped normally. new-api got stuck even then.

The eighth app is Langflow. It was still running after 50 seconds on my Mac, but on Linux it starts a different server, so I don't count it either way.

These processes don't hang forever in real life. Docker kills a container after 10 seconds by default, and Kubernetes after 30. But a killed app skips the rest of its shutdown. Data that was not saved is lost, and the log line that would tell you so is never written.

## Put one limit on the whole shutdown

In the last three rows, a time limit covered the part that got stuck. LibreChat forces an exit after 60 seconds, whatever is left. Dify's web server runs on gunicorn, which gives its workers 30 seconds and then ends them. RAGFlow gives open requests 30 seconds, and in my test that was the part waiting on the database.

Dify is the clearest case, because it is on both sides. Same project, same frozen database. The web server has a limit and exits. The background worker has none and stays.

Limits on single steps are good, but they are easy to miss. new-api had limits on its other steps, and they added up to 170 seconds. The last one, a call that saves dashboard numbers, had no limit, and that is where it stopped.

So give the whole shutdown one limit:

```js
process.on('SIGTERM', async () => {
  setTimeout(() => {
    console.error('shutdown did not finish in time, exiting anyway');
    process.exit(1);
  }, 25_000);
  await closeEverything();
  process.exit(0);
});
```

Set it a little lower than the time your platform allows before it kills the app. Then you get a log line and an exit code instead of silence. It does not save the data, so also log what was not finished.

## One app never heard the signal

LobeHub had a second problem, and it needs no outage at all. Its pre-release code has a careful shutdown that waits for open requests. In the official Docker image, that code never runs.

Docker sends the stop signal to the first process in the container. In this image, that is a small launcher script that starts the real server and does not pass the signal on. So every `docker stop` waits for the full limit and ends in a kill. With a 60-second limit, it took 60 seconds. When I made the launcher pass the signal on, it took 0.1 seconds.

I sent [a pull request](https://github.com/lobehub/lobehub/pull/25812) that does this.

## The mistake in my test

At first LobeHub passed the frozen database test. It stopped after 28 seconds, just under my 30-second line. That looked too neat.

My test client gave up on each request after 30 seconds. LobeHub was not stopping by itself. It was waiting for my client to leave. With a client that waits five minutes, as a browser might, it was still running after four.

RAGFlow also stopped after 29 seconds, so I checked it the same way. It still stopped at 30. That limit is real.

By the rules I had written down before testing, LobeHub passed. I list it with the others here because that rule was measuring my client, not the app.

If a result lands right next to a limit in your own test, find out which one you measured.

## What happened next

I reported the new-api problem with the steps and the exact line. A maintainer confirmed it and [merged a fix](https://github.com/QuantumNous/new-api/pull/8801) a little over five hours later. I ran my test again on the fixed code. It now exits after 35 seconds and logs that some numbers may be missing.

In Dify's worker, one of the causes is in Celery, the job library it uses. Someone else had already found it and written [a pull request](https://github.com/celery/celery/pull/11304).

## Try it on your own app

You need Docker and two minutes:

1. Start your app and its database, and send a real request.
2. Freeze the database: `docker pause my-database`
3. Stop the app and time it: `time docker stop -t 60 my-app`
4. Read the exit code: `docker inspect -f '{{.State.ExitCode}}' my-app`
5. Clean up: `docker unpause my-database`

Exit code 137 means Docker had to kill it. Then run it once more without step 2. If that is also 137, your app may never get the signal.

## What this does not show

These were small tests: light traffic, a fake model, one version of each app. All apps used an external database. Open WebUI and Langflow use SQLite by default, and this does not apply to that setup. I ran most of them on a Mac. I repeated the new-api test on Linux with the official image, and the LobeHub signal problem too. For Dify, LobeHub and RAGFlow I tested only shutdown, so this says nothing about how they handle other problems. Dify's worker also waits for running jobs by design, so part of its result is a choice.

I used Claude Code to build the test setup and run it. I wrote down what counts as a problem before the first run, and kept a list of every change I made to those rules.
