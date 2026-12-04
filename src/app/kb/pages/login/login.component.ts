import { Component, ElementRef, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  Validators,
  AbstractControl,
  ValidationErrors,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { KbUiService } from '../../shared/kb-ui.service';
import { KbAuthService } from '../../data/kb-auth.service';

type AuthMode = 'login' | 'register';

/** 中国大陆手机号 */
function mobileValidator(control: AbstractControl): ValidationErrors | null {
  const value = String(control.value || '').trim();
  if (!value) return null;
  return /^1[3-9]\d{9}$/.test(value) ? null : { format: true };
}

/** 注册表单：两次密码一致性（表单组级校验） */
function passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const repeat = group.get('passwordRepeat')?.value;
  return password && repeat && password !== repeat ? { mismatch: true } : null;
}

interface FieldConfig {
  name: string;
  label: string;
  id: string;
}

@Component({
  selector: 'app-kb-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.component.html',
})
export class LoginComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(KbAuthService);
  readonly ui = inject(KbUiService);

  @ViewChild('errorSummary') errorSummary?: ElementRef<HTMLElement>;

  mode: AuthMode = 'login';

  loginForm: FormGroup = this.fb.group({
    mobile: ['', { validators: [Validators.required, mobileValidator], updateOn: 'blur' }],
    password: ['', { validators: [Validators.required, Validators.minLength(6)], updateOn: 'blur' }],
    remember: [false],
  });

  registerForm: FormGroup = this.fb.group(
    {
      mobile: ['', { validators: [Validators.required, mobileValidator], updateOn: 'blur' }],
      nickname: ['', { validators: [Validators.required, Validators.minLength(2), Validators.maxLength(32)], updateOn: 'blur' }],
      password: ['', { validators: [Validators.required, Validators.minLength(6)], updateOn: 'blur' }],
      passwordRepeat: ['', { validators: [Validators.required], updateOn: 'blur' }],
    },
    { validators: passwordMatchValidator },
  );

  showPassword = false;
  submitting = false;
  submitted = false;
  authError = '';
  showFooterNote = true;

  /** 当前模式下的表单 */
  get form(): FormGroup {
    return this.mode === 'login' ? this.loginForm : this.registerForm;
  }

  get fields(): FieldConfig[] {
    return this.mode === 'login'
      ? [
          { name: 'mobile', label: '手机号', id: 'mobile' },
          { name: 'password', label: '密码', id: 'password' },
        ]
      : [
          { name: 'mobile', label: '手机号', id: 'reg-mobile' },
          { name: 'nickname', label: '昵称', id: 'reg-nickname' },
          { name: 'password', label: '密码', id: 'reg-password' },
          { name: 'passwordRepeat', label: '确认密码', id: 'reg-password-repeat' },
        ];
  }

  ngOnInit(): void {
    document.body.classList.add('kb-body');
    // 支持 /register 深链直接进入注册模式
    if (this.route.snapshot.data['mode'] === 'register') this.mode = 'register';
  }

  ngOnDestroy(): void {
    document.body.classList.remove('kb-body');
  }

  setMode(mode: AuthMode): void {
    if (this.submitting || mode === this.mode) return;
    this.mode = mode;
    this.submitted = false;
    this.authError = '';
    this.showPassword = false;
  }

  /** 字段是否应展示错误：字段确实无效，且已提交过或用户操作过 */
  shouldShowError(name: string): boolean {
    if (this.mode === 'register' && name === 'passwordRepeat' && this.registerForm.hasError('mismatch')) {
      return true;
    }
    const control = this.form.get(name);
    if (!control || control.valid) return false;
    return this.submitted || control.touched || control.dirty;
  }

  fieldError(name: string, label: string): string {
    if (this.mode === 'register' && name === 'passwordRepeat' && this.registerForm.hasError('mismatch')) {
      return '两次输入的密码不一致';
    }
    const control = this.form.get(name);
    if (!control?.errors) return '';
    if (control.errors['required']) return `请输入${label}`;
    if (control.errors['format']) return '请输入有效的 11 位手机号';
    if (control.errors['minlength']) return '密码至少 6 位';
    if (control.errors['mismatch']) return '两次输入的密码不一致';
    return '输入有误，请检查';
  }

  get formErrorList(): { id: string; label: string; message: string }[] {
    const list: { id: string; label: string; message: string }[] = [];
    for (const field of this.fields) {
      const message = this.fieldError(field.name, field.label);
      if (message) list.push({ id: field.id, label: field.label, message });
    }
    return list;
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  /** 错误摘要中的链接：阻止跳转并把焦点移动到对应输入框 */
  focusField(event: Event, id: string): void {
    event.preventDefault();
    (document.getElementById(id) as HTMLElement | null)?.focus();
  }

  submit(): void {
    this.submitted = true;
    this.authError = '';

    if (this.form.invalid) {
      this.focusErrorSummary();
      return;
    }

    this.submitting = true;
    if (this.mode === 'login') {
      this.doLogin();
    } else {
      this.doRegister();
    }
  }

  private doLogin(): void {
    const { mobile, password, remember } = this.loginForm.value;
    this.auth.login(String(mobile).trim(), String(password)).subscribe({
      next: (result) => {
        this.submitting = false;
        this.auth.saveToken(result.token, !!remember);
        const nickname = this.auth.getNickname();
        this.ui.showToast(nickname ? `登录成功，欢迎回来，${nickname}` : '登录成功，欢迎回来');
        void this.router.navigateByUrl(this.safeReturnUrl());
      },
      error: (err: Error) => {
        this.submitting = false;
        this.authError = err.message;
        this.focusErrorSummary();
      },
    });
  }

  private doRegister(): void {
    const { mobile, nickname, password, passwordRepeat } = this.registerForm.value;
    this.auth
      .register(String(mobile).trim(), String(nickname).trim(), String(password), String(passwordRepeat))
      .subscribe({
        next: () => {
          this.submitting = false;
          this.ui.showToast('注册成功，请使用手机号登录');
          this.mode = 'login';
          this.submitted = false;
          this.showPassword = false;
          this.loginForm.patchValue({ mobile: String(mobile).trim(), password: '' });
        },
        error: (err: Error) => {
          this.submitting = false;
          this.authError = err.message;
          this.focusErrorSummary();
        },
      });
  }

  private focusErrorSummary(): void {
    // 等待视图更新后把焦点移到错误摘要，便于键盘/读屏用户定位
    setTimeout(() => this.errorSummary?.nativeElement.focus(), 0);
  }

  /** 登录后回跳来源页；仅允许 /kb 开头的站内路径，防止开放重定向 */
  private safeReturnUrl(): string {
    const target = this.route.snapshot.queryParamMap.get('returnUrl') || '';
    return target.startsWith('/kb') && !target.startsWith('//') ? target : '/kb/home';
  }

  loginWith(method: string): void {
    this.ui.showToast(`${method}登录将在接入统一身份平台后开放`);
  }

  forgotPassword(): void {
    this.ui.showToast('如需重置密码，请联系所在单位的知识管理员');
  }

  goBack(): void {
    void this.router.navigate(['/kb/home']);
  }
}
