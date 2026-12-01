import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export type KbTheme = 'light' | 'dark';

/** 知识库平台原型共享 UI 状态：主题与 Toast（兼容 Angular 15，使用 RxJS） */
@Injectable({ providedIn: 'root' })
export class KbUiService {
  private readonly themeSubject = new BehaviorSubject<KbTheme>(this.readTheme());
  private readonly toastSubject = new BehaviorSubject<string | null>(null);

  readonly theme$: Observable<KbTheme> = this.themeSubject.asObservable();
  readonly toast$: Observable<string | null> = this.toastSubject.asObservable();

  private toastTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    this.applyTheme(this.themeSubject.value);
  }

  get theme(): KbTheme {
    return this.themeSubject.value;
  }

  toggleTheme(): void {
    const next: KbTheme = this.theme === 'dark' ? 'light' : 'dark';
    this.themeSubject.next(next);
    this.applyTheme(next);
    try {
      localStorage.setItem('kb-prototype-theme', next);
    } catch {
      // 原型在无存储环境下仍可用
    }
    this.showToast(next === 'dark' ? '已切换为深色主题' : '已切换为浅色主题');
  }

  showToast(message: string): void {
    this.toastSubject.next(message);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toastSubject.next(null), 3200);
  }

  private readTheme(): KbTheme {
    try {
      const saved = localStorage.getItem('kb-prototype-theme');
      if (saved === 'light' || saved === 'dark') return saved;
      if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) return 'dark';
    } catch {
      // 忽略存储不可用
    }
    return 'light';
  }

  private applyTheme(theme: KbTheme): void {
    document.documentElement.setAttribute('data-kb-theme', theme);
  }
}
