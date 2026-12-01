import { Component, HostListener, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterOutlet } from '@angular/router';
import { KbUiService } from '../shared/kb-ui.service';

interface NavItem {
  label: string;
  link: string;
  icon: string;
  toastText?: string;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

@Component({
  selector: 'app-kb-shell',
  standalone: true,
  imports: [CommonModule, RouterOutlet],
  templateUrl: './kb-shell.component.html',
  styleUrls: ['./kb-shell.component.scss'],
})
export class KbShellComponent implements OnInit, OnDestroy {
  readonly ui = inject(KbUiService);
  private readonly router = inject(Router);

  ngOnInit(): void {
    document.body.classList.add('kb-body');
  }

  ngOnDestroy(): void {
    document.body.classList.remove('kb-body');
  }

  readonly navGroups: NavGroup[] = [
    {
      label: '知识服务',
      items: [
        { label: '首页', link: '/kb/home', icon: 'home' },
        { label: '知识目录', link: '/kb/directory', icon: 'folder' },
        { label: '统一检索', link: '/kb/search', icon: 'search' },
        { label: '知识预览', link: '/kb/preview', icon: 'file' },
      ],
    },
    {
      label: '治理管理',
      items: [
        { label: '身份与组织', link: '/kb/organization', icon: 'users' },
        { label: '权限中心', link: '/kb/permission', icon: 'shield' },
      ],
    },
  ];

  navOpen = false;
  notesOpen = false;

  get currentTitle(): string {
    const titles: Record<string, string> = {
      '/kb/home': '首页',
      '/kb/directory': '知识目录',
      '/kb/search': '统一检索',
      '/kb/preview': '知识预览',
      '/kb/organization': '身份与组织',
      '/kb/permission': '权限中心',
    };
    return titles[this.cleanUrl] ?? '集团知识中心';
  }

  private get cleanUrl(): string {
    return this.router.url.split('?')[0];
  }

  isActive(item: NavItem): boolean {
    return item.toastText ? false : this.cleanUrl === item.link;
  }

  onNavClick(item: NavItem): void {
    this.navOpen = false;
    if (item.toastText) {
      this.ui.showToast(item.toastText);
      return;
    }
    void this.router.navigateByUrl(item.link);
  }

  openSearch(): void {
    void this.router.navigate(['/kb/search']);
  }

  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.openSearch();
    }
    if (event.key === 'Escape') {
      this.navOpen = false;
      this.notesOpen = false;
    }
  }
}
