'use client'

import { useState } from 'react'
import { FAULT, FROZEN, KILLED, RUN_SECONDS } from '@/lib/outage-runs'
import styles from '@/app/home.module.css'

const RUNS = {
  frozen: {
    label: 'Frozen',
    requests: FROZEN,
    title: 'One of two model servers froze for 15 seconds.',
    text: 'No request failed. But 28 of them waited more than a second for the first token, and the longest waited 15.2 seconds.',
  },
  killed: {
    label: 'Killed',
    requests: KILLED,
    title: 'Same setup, but the server was killed.',
    text: 'Two requests failed and one answer was cut off, then the gateway moved on. The slow requests at the end came after the server was started again and already said it was healthy.',
  },
}

type RunName = keyof typeof RUNS

const pct = (seconds: number) => `${(seconds / RUN_SECONDS) * 100}%`

export default function OutageChart() {
  const [name, setName] = useState<RunName>('frozen')
  const run = RUNS[name]
  const rows = run.requests.length

  return (
    <figure className={styles.figure}>
      <div className={styles.figureHead}>
        <h2 className={styles.figureTitle}>{run.title}</h2>
        <div className={styles.switch} role="group" aria-label="What happened to the server">
          {(Object.keys(RUNS) as RunName[]).map(key => (
            <button key={key} type="button" aria-pressed={key === name} onClick={() => setName(key)}>
              {RUNS[key].label}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.plot}>
        <div
          className={styles.fault}
          style={{ left: pct(FAULT.start), width: pct(FAULT.end - FAULT.start) }}
        >
          <span>Server {name}</span>
        </div>
        <svg
          viewBox={`0 0 ${RUN_SECONDS} ${rows}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={`${rows} requests in the order they were sent. ${run.text}`}
        >
          {run.requests.map(([sent, wait], i) => (
            <rect
              key={i}
              x={sent}
              y={i}
              width={1}
              height={wait === null ? 2 : 0.8}
              className={wait === null ? styles.failed : wait > 1 ? styles.waited : styles.answered}
              style={{ transform: `scaleX(${Math.max(wait ?? 0.5, 0.2)})`, transformOrigin: `${sent}px 0` }}
            />
          ))}
        </svg>
        <div className={styles.axis} aria-hidden>
          {[0, 10, 20, 30].map(s => (
            <span key={s} style={{ left: pct(s) }}>
              {s === 0 ? '0 seconds' : s}
            </span>
          ))}
        </div>
      </div>

      <figcaption className={styles.caption}>
        <p>{run.text}</p>
        <p className={styles.note}>
          Each line is one request from a real test run. Its length is the wait for the first token.{' '}
          <a className={styles.keep} href="https://github.com/YanpengQi7/inference-outage-lab#with-spare-capacity">See the data</a>
        </p>
      </figcaption>
    </figure>
  )
}
