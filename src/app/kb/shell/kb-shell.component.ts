import { Component, HostListener, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterOutlet } from '@angular/router';
import { KbUiService } from '../shared/kb-ui.service';
import { KbDocumentMockService } from '../data/kb-document-mock.service';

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
  readonly docs = inject(KbDocumentMockService);
  private readonly router = inject(Router);

  ngOnInit(): void {
    document.body.classList.add('kb-body');
    this.navGroups = this.buildNavGroups();
  }

  ngOnDestroy(): void {
    document.body.classList.remove('kb-body');
  }

  navGroups: NavGroup[] = [];

  private buildNavGroups(): NavGroup[] {
    const groups: NavGroup[] = [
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
        label: '我的工作台',
        items: [
          { label: '我的文档', link: '/kb/documents', icon: 'file' },
          { label: '上传文档', link: '/kb/documents/upload', icon: 'upload' },
          { label: '通知中心', link: '/kb/notifications', icon: 'bell' },
        ],
      },
    ];
    if (this.docs.isAdmin) {
      groups.push({
        label: '审核管理',
        items: [
          { label: '审核中心', link: '/kb/review', icon: 'shield' },
          { label: '身份与组织', link: '/kb/organization', icon: 'users' },
          { label: '权限中心', link: '/kb/permission', icon: 'shield' },
        ],
      });
    } else {
      groups.push({
        label: '治理管理',
        items: [
          { label: '身份与组织', link: '/kb/organization', icon: 'users' },
          { label: '权限中心', link: '/kb/permission', icon: 'shield' },
        ],
      });
    }
    return groups;
  }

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
      '/kb/documents': '我的文档',
      '/kb/documents/upload': '上传文档',
      '/kb/notifications': '通知中心',
      '/kb/review': '审核中心',
    };
    const url = this.cleanUrl;
    if (url.startsWith('/kb/documents/edit/')) return '编辑文档';
    if (url.startsWith('/kb/review/')) return '审核详情';
    return titles[url] ?? '集团知识中心';
  }

  private get cleanUrl(): string {
    return this.router.url.split('?')[0];
  }

  isActive(item: NavItem): boolean {
    if (item.toastText) return false;
    const url = this.cleanUrl;
    if (item.link === '/kb/review') return url === '/kb/review' || url.startsWith('/kb/review/');
    if (item.link === '/kb/documents') return url === '/kb/documents' || url.startsWith('/kb/documents/edit/');
    return url === item.link;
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

  setRole(role: 'user' | 'admin'): void {
    this.docs.setRole(role);
    this.navGroups = this.buildNavGroups();
    this.ui.showToast(role === 'admin' ? '已切换为管理员，可见审核中心' : '已切换为普通用户');
    if (role !== 'admin' && (this.cleanUrl === '/kb/review' || this.cleanUrl.startsWith('/kb/review/'))) {
      void this.router.navigate(['/kb/documents']);
    }
  }

  openNotifications(): void {
    void this.router.navigate(['/kb/notifications']);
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
