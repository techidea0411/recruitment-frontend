import { Component, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { Button } from 'primeng/button';
import { Chip } from 'primeng/chip';
import { InputText } from 'primeng/inputtext';
import { MessageService } from 'primeng/api';
import { Toast } from 'primeng/toast';
import { CandidateService } from '../../../core/services/candidate.service';
import { CandidateProfile } from '../../../core/models/candidate.model';

@Component({
  selector: 'app-candidate-list',
  standalone: true,
  imports: [TableModule, Button, Chip, InputText, FormsModule, Toast],
  providers: [MessageService],
  styles: `
    .page-hd { display:flex; align-items:flex-start; justify-content:space-between; flex-wrap:wrap; gap:1rem; margin-bottom:1.5rem; }
    .page-hd h1 { margin:0 0 .2rem; font-size:1.5rem; font-weight:700; color:#1e3a8a; }
    .page-hd p  { margin:0; color:#64748b; font-size:.875rem; }
    .search-bar { display:flex; align-items:center; gap:.5rem; }
    .loading-wrap { display:flex; align-items:center; justify-content:center; height:16rem; }
    .loading-wrap i { font-size:2.25rem; color:#2563eb; }
    .empty-wrap { display:flex; flex-direction:column; align-items:center; gap:.5rem; color:#6b7280; }
    .chips-row { display:flex; flex-wrap:wrap; gap:.25rem; }
  `,
  template: `
    <p-toast />

    <!-- Page Header -->
    <div class="page-hd">
      <div>
        <h1>Candidates</h1>
        <p>{{ total() }} candidates found</p>
      </div>
      <div class="search-bar">
        <div class="p-inputgroup">
          <span class="p-inputgroup-addon"><i class="pi pi-search"></i></span>
          <input pInputText type="text" placeholder="Search candidates..." [(ngModel)]="searchKeywordModel" (keyup.enter)="searchCandidates()" style="width:16rem;" />
        </div>
        <p-button label="Search" icon="pi pi-search" (onClick)="searchCandidates()" [loading]="loading()" />
      </div>
    </div>

    @if (loading()) {
      <div class="loading-wrap"><i class="pi pi-spin pi-spinner"></i></div>
    } @else {
      <p-table
        [value]="candidates()"
        [paginator]="true"
        [rows]="pageSize"
        [totalRecords]="total()"
        [lazy]="true"
        (onLazyLoad)="onPageChange($event)"
        [rowHover]="true"
        styleClass="p-datatable-sm"
        [showCurrentPageReport]="true"
        currentPageReportTemplate="Showing {first} to {last} of {totalRecords} candidates"
      >
        <ng-template #header>
          <tr>
            <th pSortableColumn="firstName">Name</th>
            <th>Email</th>
            <th>Skills</th>
            <th>Experience Years</th>
            <th>Current Company</th>
            <th class="text-center">Actions</th>
          </tr>
        </ng-template>

        <ng-template #body let-candidate>
          <tr class="cursor-pointer">
            <td class="font-medium text-gray-800">
              {{ candidate.firstName }} {{ candidate.lastName }}
            </td>
            <td>{{ candidate.email }}</td>
            <td>
              <div class="chips-row">
                @for (skill of getTopSkills(candidate.skills); track skill) {
                  <p-chip [label]="skill" styleClass="text-xs" />
                }
              </div>
            </td>
            <td>
              @if (candidate.experienceYears != null) {
                {{ candidate.experienceYears }} yrs
              } @else {
                <span style="color:#9ca3af;">—</span>
              }
            </td>
            <td>
              @if (candidate.currentCompany) {
                {{ candidate.currentCompany }}
              } @else {
                <span style="color:#9ca3af;">—</span>
              }
            </td>
            <td class="text-center">
              <p-button
                label="View Profile"
                icon="pi pi-user"
                severity="info"
                [text]="true"
                (onClick)="viewProfile(candidate)"
              />
            </td>
          </tr>
        </ng-template>

        <ng-template #emptymessage>
          <tr>
            <td colspan="6" class="text-center py-12">
              <div class="empty-wrap">
                <i class="pi pi-users" style="font-size:2.25rem;"></i>
                <p class="text-lg font-medium">No candidates found</p>
                @if (searchKeyword()) {
                  <p class="text-sm">Try adjusting your search criteria</p>
                }
              </div>
            </td>
          </tr>
        </ng-template>
      </p-table>
    }
  `,
})
export class CandidateListComponent implements OnInit {
  private readonly candidateService = inject(CandidateService);
  private readonly router = inject(Router);
  private readonly messageService = inject(MessageService);

  candidates = signal<CandidateProfile[]>([]);
  loading = signal(false);
  total = signal(0);
  searchKeyword = signal('');

  searchKeywordModel = '';
  currentPage = 0;
  pageSize = 10;

  private loadPending = false;

  ngOnInit(): void { }

  loadCandidates(): void {
    if (this.loadPending) return;
    this.loadPending = true;
    this.loading.set(true);
    this.candidateService.searchCandidates(this.searchKeyword(), this.currentPage, this.pageSize).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.candidates.set(res.data.content);
          this.total.set(res.data.totalElements);
        }
        this.loading.set(false);
        this.loadPending = false;
      },
      error: () => {
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to load candidates' });
        this.loading.set(false);
        this.loadPending = false;
      },
    });
  }

  searchCandidates(): void {
    this.searchKeyword.set(this.searchKeywordModel);
    this.currentPage = 0;
    this.loadCandidates();
  }

  onPageChange(event: any): void {
    const page = Math.floor(event.first / event.rows);
    const size = event.rows;
    if (page === this.currentPage && size === this.pageSize && this.candidates().length > 0) {
      return;
    }
    this.currentPage = page;
    this.pageSize = size;
    this.loadCandidates();
  }

  viewProfile(candidate: CandidateProfile): void {
    this.router.navigate(['/candidates', candidate.userId]);
  }

  getTopSkills(skills: string | undefined): string[] {
    if (!skills) return [];
    return skills.split(',').map(s => s.trim()).filter(Boolean).slice(0, 3);
  }
}
