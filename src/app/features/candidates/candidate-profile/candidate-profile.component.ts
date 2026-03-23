import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { DatePipe } from '@angular/common';
import { Card } from 'primeng/card';
import { Button } from 'primeng/button';
import { Chip } from 'primeng/chip';
import { Tag } from 'primeng/tag';
import { Divider } from 'primeng/divider';
import { MessageService } from 'primeng/api';
import { Toast } from 'primeng/toast';
import { CandidateService } from '../../../core/services/candidate.service';
import { AuthService } from '../../../core/services/auth.service';
import { CandidateProfile } from '../../../core/models/candidate.model';

@Component({
  selector: 'app-candidate-profile',
  standalone: true,
  imports: [Card, Button, Chip, Tag, Divider, DatePipe, Toast],
  providers: [MessageService],
  styles: `
    .loading-wrap { display:flex; align-items:center; justify-content:center; height:16rem; }
    .loading-wrap i { font-size:2.25rem; color:#2563eb; }
    .empty-state { display:flex; flex-direction:column; align-items:center; justify-content:center; height:16rem; gap:.75rem; color:#6b7280; }
    .empty-state i { font-size:3rem; }
    .empty-state p { font-size:1.1rem; font-weight:500; margin:0; }
    .profile-wrap { max-width:56rem; margin:0 auto; display:flex; flex-direction:column; gap:1.5rem; }
    .profile-hd { display:flex; align-items:flex-start; gap:1.5rem; flex-wrap:wrap; }
    .avatar-circle { width:6rem; height:6rem; border-radius:50%; background:#2563eb; display:flex; align-items:center; justify-content:center; color:white; font-size:1.875rem; font-weight:700; flex-shrink:0; }
    .profile-info { flex:1; min-width:0; }
    .profile-name { font-size:1.75rem; font-weight:700; color:#1f2937; margin:0 0 .25rem; }
    .profile-headline { font-size:1rem; color:#4b5563; margin:0 0 .75rem; }
    .contact-row { display:flex; flex-wrap:wrap; gap:1rem; font-size:.875rem; color:#6b7280; margin-bottom:.75rem; }
    .contact-row span { display:flex; align-items:center; gap:.25rem; }
    .links-row { display:flex; flex-wrap:wrap; gap:.75rem; }
    .ext-link { display:flex; align-items:center; gap:.25rem; font-size:.875rem; text-decoration:none; }
    .ext-link:hover { text-decoration:underline; }
    .ext-link.portfolio { color:#2563eb; }
    .ext-link.linkedin { color:#2563eb; }
    .ext-link.github { color:#374151; }
    .resume-dl { flex-shrink:0; }
    .card-section-hd { padding:1.25rem 1.5rem .5rem; }
    .card-section-hd h2 { font-size:1.1rem; font-weight:600; color:#1f2937; display:flex; align-items:center; gap:.5rem; margin:0; }
    .card-section-hd h2 i { color:#2563eb; }
    .chips-wrap { display:flex; flex-wrap:wrap; gap:.5rem; }
    .entry-list { display:flex; flex-direction:column; gap:1rem; }
    .entry { }
    .entry-hd { display:flex; align-items:flex-start; justify-content:space-between; gap:1rem; }
    .entry-left { flex:1; min-width:0; }
    .entry-title { font-size:1rem; font-weight:600; color:#1f2937; margin:0 0 .2rem; }
    .entry-org { font-size:.875rem; font-weight:500; color:#2563eb; margin:0 0 .15rem; }
    .entry-sub { font-size:.8rem; color:#6b7280; margin:0; display:flex; align-items:center; gap:.25rem; }
    .entry-right { text-align:right; font-size:.8rem; color:#6b7280; flex-shrink:0; }
    .entry-right p { margin:0 0 .25rem; }
    .entry-desc { font-size:.875rem; color:#4b5563; line-height:1.6; margin:.5rem 0 0; }
  `,
  template: `
    <p-toast />

    @if (loading()) {
      <div class="loading-wrap"><i class="pi pi-spin pi-spinner"></i></div>
    }

    @if (!loading() && profile()) {
      <div class="profile-wrap">

        <!-- Profile Header -->
        <p-card>
          <div class="profile-hd">
            <div class="avatar-circle">{{ getInitials() }}</div>
            <div class="profile-info">
              <h1 class="profile-name">{{ profile()!.firstName }} {{ profile()!.lastName }}</h1>
              @if (profile()!.headline) {
                <p class="profile-headline">{{ profile()!.headline }}</p>
              }
              <div class="contact-row">
                @if (profile()!.city || profile()!.country) {
                  <span><i class="pi pi-map-marker"></i> {{ getLocation() }}</span>
                }
                @if (profile()!.email) {
                  <span><i class="pi pi-envelope"></i> {{ profile()!.email }}</span>
                }
                @if (profile()!.phone) {
                  <span><i class="pi pi-phone"></i> {{ profile()!.phone }}</span>
                }
              </div>
              <div class="links-row">
                @if (profile()!.portfolioUrl) {
                  <a [href]="profile()!.portfolioUrl" target="_blank" rel="noopener noreferrer" class="ext-link portfolio">
                    <i class="pi pi-globe"></i> Portfolio
                  </a>
                }
                @if (profile()!.linkedinUrl) {
                  <a [href]="profile()!.linkedinUrl" target="_blank" rel="noopener noreferrer" class="ext-link linkedin">
                    <i class="pi pi-linkedin"></i> LinkedIn
                  </a>
                }
                @if (profile()!.githubUrl) {
                  <a [href]="profile()!.githubUrl" target="_blank" rel="noopener noreferrer" class="ext-link github">
                    <i class="pi pi-github"></i> GitHub
                  </a>
                }
              </div>
            </div>
            @if (profile()!.resumeUrl || profile()!.resumePath) {
              <div class="resume-dl">
                <a [href]="profile()!.resumeUrl || profile()!.resumePath" target="_blank" rel="noopener noreferrer" download>
                  <p-button label="Download Resume" icon="pi pi-download" severity="secondary" />
                </a>
              </div>
            }
          </div>
        </p-card>

        <!-- Summary -->
        @if (profile()!.summary) {
          <p-card>
            <ng-template #header>
              <div class="card-section-hd"><h2><i class="pi pi-align-left"></i> Summary</h2></div>
            </ng-template>
            <p style="color:#374151;line-height:1.7;margin:0;">{{ profile()!.summary }}</p>
          </p-card>
        }

        <!-- Skills -->
        @if (profile()!.skills) {
          <p-card>
            <ng-template #header>
              <div class="card-section-hd"><h2><i class="pi pi-star"></i> Skills</h2></div>
            </ng-template>
            <div class="chips-wrap">
              @for (skill of getSkillsList(); track skill) {
                <p-chip [label]="skill" />
              }
            </div>
          </p-card>
        }

        <!-- Experience -->
        @if (profile()!.experiences && profile()!.experiences.length > 0) {
          <p-card>
            <ng-template #header>
              <div class="card-section-hd"><h2><i class="pi pi-briefcase"></i> Experience</h2></div>
            </ng-template>
            <div class="entry-list">
              @for (exp of profile()!.experiences; track exp.id; let last = $last) {
                <div class="entry">
                  <div class="entry-hd">
                    <div class="entry-left">
                      <p class="entry-title">{{ exp.title }}</p>
                      <p class="entry-org">{{ exp.company }}</p>
                      @if (exp.location) {
                        <p class="entry-sub"><i class="pi pi-map-marker" style="font-size:.7rem;"></i> {{ exp.location }}</p>
                      }
                    </div>
                    <div class="entry-right">
                      <p>{{ exp.startDate | date:'MMM yyyy' }} — {{ exp.current ? 'Present' : (exp.endDate | date:'MMM yyyy') }}</p>
                      @if (exp.current) { <p-tag value="Current" severity="success" styleClass="text-xs" /> }
                    </div>
                  </div>
                  @if (exp.description) {
                    <p class="entry-desc">{{ exp.description }}</p>
                  }
                  @if (!last) { <p-divider /> }
                </div>
              }
            </div>
          </p-card>
        }

        <!-- Education -->
        @if (profile()!.educations && profile()!.educations.length > 0) {
          <p-card>
            <ng-template #header>
              <div class="card-section-hd"><h2><i class="pi pi-graduation-cap"></i> Education</h2></div>
            </ng-template>
            <div class="entry-list">
              @for (edu of profile()!.educations; track edu.id; let last = $last) {
                <div class="entry">
                  <div class="entry-hd">
                    <div class="entry-left">
                      <p class="entry-title">{{ edu.degree }}</p>
                      <p class="entry-org">{{ edu.institution }}</p>
                      <p class="entry-sub">{{ edu.fieldOfStudy }}</p>
                      @if (edu.grade) { <p class="entry-sub">Grade: {{ edu.grade }}</p> }
                    </div>
                    <div class="entry-right">
                      <p>{{ edu.startDate | date:'yyyy' }} — {{ edu.endDate ? (edu.endDate | date:'yyyy') : 'Present' }}</p>
                    </div>
                  </div>
                  @if (!last) { <p-divider /> }
                </div>
              }
            </div>
          </p-card>
        }

      </div>
    }

    @if (!loading() && !profile()) {
      <div class="empty-state">
        <i class="pi pi-user-minus"></i>
        <p>Candidate profile not found</p>
      </div>
    }
  `,
})
export class CandidateProfileComponent implements OnInit {
  private readonly candidateService = inject(CandidateService);
  private readonly route = inject(ActivatedRoute);
  readonly authService = inject(AuthService);
  private readonly messageService = inject(MessageService);

  profile = signal<CandidateProfile | null>(null);
  loading = signal(false);

  ngOnInit(): void {
    const userId = this.route.snapshot.paramMap.get('id');
    if (userId) {
      this.loadProfile(userId);
    }
  }

  loadProfile(userId: string): void {
    this.loading.set(true);
    this.candidateService.getProfile(userId).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.profile.set(res.data);
        }
        this.loading.set(false);
      },
      error: () => {
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to load candidate profile' });
        this.loading.set(false);
      },
    });
  }

  getInitials(): string {
    const p = this.profile();
    if (!p) return '?';
    return `${p.firstName?.charAt(0) ?? ''}${p.lastName?.charAt(0) ?? ''}`.toUpperCase();
  }

  getLocation(): string {
    const p = this.profile();
    return [p?.city, p?.country].filter(v => !!v).join(', ');
  }

  getSkillsList(): string[] {
    const skills = this.profile()?.skills;
    if (!skills) return [];
    return skills.split(',').map(s => s.trim()).filter(Boolean);
  }
}
