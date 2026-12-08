'use client';

import {type CSSProperties, useState} from 'react';

import styles from './CopyColor.module.css';

export default function CopyColor({name, hex}: {name: string; hex: string}) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'error'>('idle');

  async function copyColor() {
    try {
      await navigator.clipboard.writeText(hex);
      setStatus('copied');
    } catch {
      setStatus('error');
    }
  }

  const swatch: CSSProperties & {'--swatch': string} = {'--swatch': hex};

  return (
    <li className={styles.color} style={swatch}>
      <span className={styles.name}>{name}</span>
      <code>{hex}</code>
      <button type="button" onClick={copyColor} aria-label={`Copy ${name} hex code`}>
        <svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {status === 'copied' ? (
            <path d="M20 6 9 17l-5-5" />
          ) : (
            <>
              <rect width="14" height="14" x="8" y="8" rx="2" />
              <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
            </>
          )}
        </svg>
      </button>
      <span role="status" className={styles.status}>
        {status === 'copied' && `${hex} copied.`}
        {status === 'error' && 'Copy unavailable. Select the hex code to copy it.'}
      </span>
    </li>
  );
}
