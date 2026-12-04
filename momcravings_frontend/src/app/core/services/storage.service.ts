import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { environment } from '../../../environments/environment';

/**
 * Thin, failure-tolerant wrapper around localStorage. All keys are prefixed so the
 * app never collides with other apps on the same origin. Private browsing or blocked
 * storage degrades gracefully to an in-memory map. On the server (SSR) only the in-memory
 * map is used, so every request renders from fresh seed/API data.
 */
@Injectable({ providedIn: 'root' })
export class StorageService {
  private readonly prefix = `${environment.storagePrefix}.`;
  private readonly memory = new Map<string, string>();
  private readonly local: Storage | null = isPlatformBrowser(inject(PLATFORM_ID)) ? safeLocalStorage() : null;

  get<T>(key: string): T | null {
    const raw = this.readRaw(this.prefix + key);
    if (raw === null) {
      return null;
    }
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  set<T>(key: string, value: T): void {
    this.writeRaw(this.prefix + key, JSON.stringify(value));
  }

  remove(key: string): void {
    this.memory.delete(this.prefix + key);
    try {
      this.local?.removeItem(this.prefix + key);
    } catch {
      /* storage unavailable: memory copy already removed */
    }
  }

  /** Remove every key starting with the given (unprefixed) segment. */
  removeWhere(startsWith: string): void {
    const full = this.prefix + startsWith;
    [...this.memory.keys()].filter((k) => k.startsWith(full)).forEach((k) => this.memory.delete(k));
    const local = this.local;
    if (!local) {
      return;
    }
    try {
      Object.keys(local)
        .filter((k) => k.startsWith(full))
        .forEach((k) => local.removeItem(k));
    } catch {
      /* storage unavailable */
    }
  }

  private readRaw(key: string): string | null {
    try {
      return this.local?.getItem(key) ?? this.memory.get(key) ?? null;
    } catch {
      return this.memory.get(key) ?? null;
    }
  }

  private writeRaw(key: string, value: string): void {
    this.memory.set(key, value);
    try {
      this.local?.setItem(key, value);
    } catch {
      /* quota exceeded or storage blocked: keep the in-memory copy */
    }
  }
}

function safeLocalStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
