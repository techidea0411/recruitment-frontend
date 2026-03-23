import { Component, inject, OnInit, signal } from '@angular/core';
import { ReactiveFormsModule, FormsModule, FormBuilder, FormGroup } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { TableModule } from 'primeng/table';
import { Button } from 'primeng/button';
import { Tag } from 'primeng/tag';
import { Select } from 'primeng/select';
import { Dialog } from 'primeng/dialog';
import { InputText } from 'primeng/inputtext';
import { ToggleSwitch } from 'primeng/toggleswitch';
import { MessageService } from 'primeng/api';
import { Toast } from 'primeng/toast';
import { UserService } from '../../../core/services/user.service';
import { User } from '../../../core/models/user.model';

interface RoleOption {
  label: string;
  value: string;
}

@Component({
  selector: 'app-user-management',
  standalone: true,
  imports: [
    ReactiveFormsModule, FormsModule, DatePipe,
    TableModule, Button, Tag, Select, Dialog,
    InputText, ToggleSwitch, Toast,
  ],
  providers: [MessageService],
  styles: `
    .page-hd { display:flex; align-items:flex-start; justify-content:space-between; margin-bottom:1.5rem; }
    .page-hd h1 { margin:0 0 .2rem; font-size:1.5rem; font-weight:700; color:#1e3a8a; }
    .page-hd p  { margin:0; color:#64748b; font-size:.875rem; }
    .loading-wrap { display:flex; align-items:center; justify-content:center; height:16rem; }
    .loading-wrap i { font-size:2.25rem; color:#2563eb; }
    .role-wrap { display:flex; flex-wrap:wrap; gap:.25rem; }
    .action-row { display:flex; align-items:center; justify-content:center; gap:.25rem; }
    .empty-wrap { display:flex; flex-direction:column; align-items:center; gap:.5rem; color:#6b7280; }
    .empty-wrap i { font-size:2.25rem; }

    /* Edit dialog form */
    :host ::ng-deep .p-dialog .dialog-form { padding:.5rem 0; }
    :host ::ng-deep .p-dialog .form-grid-2 { display:grid; grid-template-columns:1fr 1fr; gap:1rem; margin-bottom:1rem; }
    :host ::ng-deep .p-dialog .form-field { display:flex; flex-direction:column; gap:.3rem; }
    :host ::ng-deep .p-dialog .form-field label { font-size:.82rem; font-weight:600; color:#334155; }
    :host ::ng-deep .p-dialog .toggle-row { display:flex; align-items:center; gap:.75rem; margin-bottom:1rem; }
    :host ::ng-deep .p-dialog .dialog-actions { display:flex; justify-content:flex-end; gap:.5rem; }
  `,
  template: `
    <p-toast />

    <!-- Page Header -->
    <div class="page-hd">
      <div>
        <h1>User Management</h1>
        <p>Manage all users in the system</p>
      </div>
    </div>

    <!-- Filters -->
    <div class="mb-4">
      <p-select
        [options]="roleOptions"
        [(ngModel)]="selectedRole"
        optionLabel="label"
        optionValue="value"
        placeholder="Filter by role"
        (onChange)="onRoleFilter()"
        styleClass="w-56"
      />
    </div>

    @if (loading()) {
      <div class="loading-wrap"><i class="pi pi-spin pi-spinner"></i></div>
    } @else {
      <p-table
        [value]="users()"
        [paginator]="true"
        [rows]="pageSize"
        [totalRecords]="total()"
        [lazy]="true"
        (onLazyLoad)="onPageChange($event)"
        [rowHover]="true"
        styleClass="p-datatable-sm"
        [showCurrentPageReport]="true"
        currentPageReportTemplate="Showing {first} to {last} of {totalRecords} users"
      >
        <ng-template #header>
          <tr>
            <th pSortableColumn="firstName">Name</th>
            <th>Email</th>
            <th>Roles</th>
            <th>Status</th>
            <th pSortableColumn="createdAt">Created Date</th>
            <th class="text-center">Actions</th>
          </tr>
        </ng-template>

        <ng-template #body let-user>
          <tr>
            <td class="font-medium text-gray-800">
              {{ user.firstName }} {{ user.lastName }}
            </td>
            <td>{{ user.email }}</td>
            <td>
              <div class="role-wrap">
                @for (role of user.roles; track role) {
                  <p-tag [value]="formatRole(role)" [severity]="getRoleSeverity(role)" />
                }
              </div>
            </td>
            <td>
              <p-tag
                [value]="user.active ? 'Active' : 'Inactive'"
                [severity]="user.active ? 'success' : 'danger'"
              />
            </td>
            <td>{{ user.createdAt | date:'mediumDate' }}</td>
            <td class="text-center">
              <div class="action-row">
                <p-button
                  icon="pi pi-pencil"
                  [text]="true"
                  severity="secondary"
                  pTooltip="Edit User"
                  (onClick)="openEditDialog(user)"
                />
                @if (user.active) {
                  <p-button
                    icon="pi pi-ban"
                    [text]="true"
                    severity="danger"
                    pTooltip="Deactivate"
                    (onClick)="toggleActive(user)"
                  />
                } @else {
                  <p-button
                    icon="pi pi-check-circle"
                    [text]="true"
                    severity="success"
                    pTooltip="Activate"
                    (onClick)="toggleActive(user)"
                  />
                }
              </div>
            </td>
          </tr>
        </ng-template>

        <ng-template #emptymessage>
          <tr>
            <td colspan="6" class="text-center py-12">
              <div class="empty-wrap">
                <i class="pi pi-users"></i>
                <p class="text-lg font-medium">No users found</p>
              </div>
            </td>
          </tr>
        </ng-template>
      </p-table>
    }

    <!-- Edit User Dialog -->
    <p-dialog
      [(visible)]="editDialog"
      [modal]="true"
      [style]="{ width: '460px' }"
      header="Edit User"
      [draggable]="false"
    >
      @if (selectedUser()) {
        <form [formGroup]="editForm" (ngSubmit)="submitEdit()" class="dialog-form">
          <div class="form-grid-2">
            <div class="form-field"><label>First Name</label><input pInputText formControlName="firstName" placeholder="First name" /></div>
            <div class="form-field"><label>Last Name</label><input pInputText formControlName="lastName" placeholder="Last name" /></div>
          </div>
          <div class="form-field"><label>Phone</label><input pInputText formControlName="phone" placeholder="Phone number" /></div>
          <div class="toggle-row">
            <p-toggleswitch formControlName="active" inputId="activeToggle" />
            <label for="activeToggle" style="font-size:.875rem;cursor:pointer;color:#374151;">Active Account</label>
          </div>
          <div class="dialog-actions">
            <p-button label="Cancel" severity="secondary" [text]="true" (onClick)="editDialog = false" />
            <p-button label="Save Changes" icon="pi pi-save" type="submit" [loading]="savingUser()" />
          </div>
        </form>
      }
    </p-dialog>
  `,
})
export class UserManagementComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly messageService = inject(MessageService);
  private readonly fb = inject(FormBuilder);

  users = signal<User[]>([]);
  loading = signal(false);
  editDialog = false;
  selectedUser = signal<User | null>(null);
  savingUser = signal(false);
  total = signal(0);

  currentPage = 0;
  pageSize = 10;
  selectedRole = 'ALL';

  roleOptions: RoleOption[] = [
    { label: 'All Roles', value: 'ALL' },
    { label: 'Admin', value: 'ROLE_ADMIN' },
    { label: 'Recruiter', value: 'ROLE_RECRUITER' },
    { label: 'Candidate', value: 'ROLE_CANDIDATE' },
  ];

  editForm: FormGroup = this.fb.group({
    firstName: [''],
    lastName: [''],
    phone: [''],
    active: [true],
  });

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading.set(true);

    const obs = this.selectedRole && this.selectedRole !== 'ALL'
      ? this.userService.getUsersByRole(this.selectedRole, this.currentPage, this.pageSize)
      : this.userService.getAllUsers(this.currentPage, this.pageSize);

    obs.subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.users.set(res.data.content);
          this.total.set(res.data.totalElements);
        }
        this.loading.set(false);
      },
      error: () => {
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to load users' });
        this.loading.set(false);
      },
    });
  }

  onRoleFilter(): void {
    this.currentPage = 0;
    this.loadUsers();
  }

  onPageChange(event: any): void {
    this.currentPage = Math.floor(event.first / event.rows);
    this.pageSize = event.rows;
    this.loadUsers();
  }

  openEditDialog(user: User): void {
    this.selectedUser.set(user);
    this.editForm.patchValue({
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone ?? '',
      active: user.active,
    });
    this.editDialog = true;
  }

  submitEdit(): void {
    const user = this.selectedUser();
    if (!user) return;
    this.savingUser.set(true);
    this.userService.updateUser(user.id, this.editForm.value).subscribe({
      next: (res) => {
        if (res.success) {
          this.messageService.add({ severity: 'success', summary: 'Success', detail: 'User updated successfully' });
          this.editDialog = false;
          this.loadUsers();
        }
        this.savingUser.set(false);
      },
      error: () => {
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to update user' });
        this.savingUser.set(false);
      },
    });
  }

  toggleActive(user: User): void {
    const obs = user.active
      ? this.userService.deactivateUser(user.id)
      : this.userService.activateUser(user.id);

    obs.subscribe({
      next: (res) => {
        if (res.success) {
          this.messageService.add({
            severity: 'success',
            summary: 'Success',
            detail: `User ${user.active ? 'deactivated' : 'activated'} successfully`,
          });
          this.loadUsers();
        }
      },
      error: () => {
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to update user status' });
      },
    });
  }

  formatRole(role: string): string {
    return role.replace('ROLE_', '').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  }

  getRoleSeverity(role: string): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
    const map: Record<string, 'success' | 'info' | 'warn' | 'danger' | 'secondary'> = {
      ROLE_ADMIN: 'danger',
      ROLE_RECRUITER: 'info',
      ROLE_CANDIDATE: 'success',
    };
    return map[role] ?? 'secondary';
  }
}
