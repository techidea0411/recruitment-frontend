import { Component, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Button } from 'primeng/button';
import { Badge } from 'primeng/badge';
import { Tag } from 'primeng/tag';
import { Paginator } from 'primeng/paginator';
import { MessageService } from 'primeng/api';
import { Toast } from 'primeng/toast';
import { NotificationService } from '../../core/services/notification.service';
import { AuthService } from '../../core/services/auth.service';
import { Notification } from '../../core/models/notification.model';

@Component({
  selector: 'app-notification-list',
  standalone: true,
  imports: [DatePipe, Button, Badge, Tag, Paginator, Toast],
  providers: [MessageService],
  styles: `
    .page-hd { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:1rem; margin-bottom:1.5rem; }
    .page-hd-left { display:flex; align-items:center; gap:.75rem; }
    .page-hd h1 { margin:0; font-size:1.5rem; font-weight:700; color:#1e3a8a; }
    .loading-wrap { display:flex; align-items:center; justify-content:center; height:16rem; }
    .loading-wrap i { font-size:2.25rem; color:#2563eb; }
    .empty-state { display:flex; flex-direction:column; align-items:center; justify-content:center; height:16rem; gap:1rem; color:#9ca3af; text-align:center; }
    .empty-state i { font-size:3.75rem; }
    .empty-state p.title { font-size:1.25rem; font-weight:500; margin:0; color:#6b7280; }
    .empty-state p.sub { font-size:.875rem; margin:0; }
    .notif-list { display:flex; flex-direction:column; gap:.75rem; }
    .notif-card { border-radius:.75rem; padding:1rem; cursor:pointer; transition:box-shadow .2s; border:1px solid #e5e7eb; background:white; }
    .notif-card.unread { background:#eff6ff; border-color:#bfdbfe; box-shadow:0 1px 3px rgba(0,0,0,.06); }
    .notif-card:hover { box-shadow:0 4px 12px rgba(0,0,0,.08); }
    .notif-body { display:flex; align-items:flex-start; gap:1rem; }
    .notif-icon { flex-shrink:0; width:2.5rem; height:2.5rem; border-radius:9999px; display:flex; align-items:center; justify-content:center; }
    .notif-icon i { font-size:1.1rem; }
    .notif-content { flex:1; min-width:0; }
    .notif-header { display:flex; align-items:flex-start; justify-content:space-between; gap:.5rem; }
    .notif-title { font-size:.9rem; font-weight:600; color:#1f2937; margin:0 0 .2rem; }
    .notif-title.bold { font-weight:700; }
    .notif-msg { font-size:.8rem; color:#4b5563; margin:.25rem 0 0; line-height:1.5; }
    .notif-meta { display:flex; flex-direction:column; align-items:flex-end; gap:.25rem; flex-shrink:0; }
    .notif-time { font-size:.72rem; color:#9ca3af; white-space:nowrap; }
    .unread-dot { width:.625rem; height:.625rem; border-radius:50%; background:#3b82f6; display:block; }
    .notif-footer { margin-top:.5rem; }
  `,
  template: `
    <p-toast />

    <!-- Page Header -->
    <div class="page-hd">
      <div class="page-hd-left">
        <h1>Notifications</h1>
        @if (unreadCount() > 0) {
          <p-badge [value]="unreadCount().toString()" severity="danger" />
        }
      </div>
      @if (unreadCount() > 0) {
        <p-button label="Mark All as Read" icon="pi pi-check-square" severity="secondary" [outlined]="true" (onClick)="markAllAsRead()" [loading]="markingAll()" />
      }
    </div>

    @if (loading()) {
      <div class="loading-wrap"><i class="pi pi-spin pi-spinner"></i></div>
    } @else if (notifications().length === 0) {
      <div class="empty-state">
        <i class="pi pi-bell-slash"></i>
        <p class="title">No notifications yet</p>
        <p class="sub">You're all caught up! Check back later.</p>
      </div>
    } @else {
      <div class="notif-list">
        @for (notification of notifications(); track notification.id) {
          <div
            class="notif-card"
            [class.unread]="!notification.readStatus"
            (click)="onNotificationClick(notification)"
          >
            <div class="notif-body">
              <div class="notif-icon" [class]="getIconBg(notification.type)">
                <i [class]="getTypeIcon(notification.type)"></i>
              </div>
              <div class="notif-content">
                <div class="notif-header">
                  <div>
                    <p class="notif-title" [class.bold]="!notification.readStatus">{{ notification.title }}</p>
                    <p class="notif-msg">{{ notification.message }}</p>
                  </div>
                  <div class="notif-meta">
                    <span class="notif-time">{{ notification.createdAt | date:'MMM d, h:mm a' }}</span>
                    @if (!notification.readStatus) { <span class="unread-dot"></span> }
                  </div>
                </div>
                <div class="notif-footer">
                  <p-tag [value]="formatType(notification.type)" [severity]="getTypeSeverity(notification.type)" styleClass="text-xs" />
                </div>
              </div>
            </div>
          </div>
        }
      </div>

      @if (total() > pageSize) {
        <p-paginator [rows]="pageSize" [totalRecords]="total()" [first]="currentPage * pageSize" (onPageChange)="onPageChange($event)" styleClass="mt-6" />
      }
    }
  `,
})
export class NotificationListComponent implements OnInit {
  private readonly notificationService = inject(NotificationService);
  readonly authService = inject(AuthService);
  private readonly messageService = inject(MessageService);

  notifications = signal<Notification[]>([]);
  loading = signal(false);
  unreadCount = signal(0);
  markingAll = signal(false);
  total = signal(0);

  currentPage = 0;
  pageSize = 10;

  ngOnInit(): void {
    this.loadNotifications();
    this.loadUnreadCount();
  }

  loadNotifications(): void {
    this.loading.set(true);
    this.notificationService.getNotifications(this.currentPage, this.pageSize).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.notifications.set(res.data.content);
          this.total.set(res.data.totalElements);
        }
        this.loading.set(false);
      },
      error: () => {
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to load notifications' });
        this.loading.set(false);
      },
    });
  }

  loadUnreadCount(): void {
    this.notificationService.getUnreadCount().subscribe({
      next: (res) => {
        if (res.success && res.data != null) {
          this.unreadCount.set(res.data);
        }
      },
    });
  }

  onNotificationClick(notification: Notification): void {
    if (!notification.readStatus) {
      this.notificationService.markAsRead(notification.id).subscribe({
        next: (res) => {
          if (res.success) {
            this.notifications.update(list =>
              list.map(n => n.id === notification.id ? { ...n, readStatus: true } : n)
            );
            this.unreadCount.update(count => Math.max(0, count - 1));
          }
        },
        error: () => {
          this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to mark as read' });
        },
      });
    }
  }

  markAllAsRead(): void {
    this.markingAll.set(true);
    this.notificationService.markAllAsRead().subscribe({
      next: (res) => {
        if (res.success) {
          this.notifications.update(list => list.map(n => ({ ...n, readStatus: true })));
          this.unreadCount.set(0);
          this.messageService.add({ severity: 'success', summary: 'Done', detail: 'All notifications marked as read' });
        }
        this.markingAll.set(false);
      },
      error: () => {
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to mark all as read' });
        this.markingAll.set(false);
      },
    });
  }

  onPageChange(event: any): void {
    this.currentPage = event.page;
    this.loadNotifications();
  }

  getTypeIcon(type: string): string {
    const icons: Record<string, string> = {
      APPLICATION_RECEIVED: 'pi pi-file-check text-blue-600',
      APPLICATION_STATUS_CHANGED: 'pi pi-refresh text-orange-600',
      INTERVIEW_SCHEDULED: 'pi pi-calendar text-purple-600',
      INTERVIEW_UPDATED: 'pi pi-calendar-clock text-purple-600',
      JOB_PUBLISHED: 'pi pi-briefcase text-green-600',
      OFFER_EXTENDED: 'pi pi-gift text-yellow-600',
      SYSTEM: 'pi pi-info-circle text-gray-600',
    };
    return icons[type] ?? 'pi pi-bell text-gray-500';
  }

  getIconBg(type: string): string {
    const bgs: Record<string, string> = {
      APPLICATION_RECEIVED: 'bg-blue-100',
      APPLICATION_STATUS_CHANGED: 'bg-orange-100',
      INTERVIEW_SCHEDULED: 'bg-purple-100',
      INTERVIEW_UPDATED: 'bg-purple-100',
      JOB_PUBLISHED: 'bg-green-100',
      OFFER_EXTENDED: 'bg-yellow-100',
      SYSTEM: 'bg-gray-100',
    };
    return bgs[type] ?? 'bg-gray-100';
  }

  getTypeSeverity(type: string): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
    const map: Record<string, 'success' | 'info' | 'warn' | 'danger' | 'secondary'> = {
      APPLICATION_RECEIVED: 'info',
      APPLICATION_STATUS_CHANGED: 'warn',
      INTERVIEW_SCHEDULED: 'success',
      INTERVIEW_UPDATED: 'info',
      JOB_PUBLISHED: 'success',
      OFFER_EXTENDED: 'warn',
      SYSTEM: 'secondary',
    };
    return map[type] ?? 'secondary';
  }

  formatType(type: string): string {
    return type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  }
}
