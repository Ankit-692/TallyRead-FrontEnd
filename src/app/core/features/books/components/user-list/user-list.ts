import { ChangeDetectorRef, Component, HostListener, OnInit } from '@angular/core';
import { BookService } from '../../../../services/book-service';
import { book, updateRequest } from '../../../../models/book.Interface';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { NotificationService } from '../../../../services/notification-service';
import { UserService } from '../../../../services/user-service';
import { RouterLink } from '@angular/router';

type SortOption =
  | 'updated-desc'
  | 'added-desc'
  | 'added-asc'
  | 'progress-desc'
  | 'pages-desc'
  | 'title-asc'
  | 'rating-desc';

@Component({
  selector: 'app-user-list',
  imports: [FormsModule, CommonModule, RouterLink],
  templateUrl: './user-list.html',
  styleUrl: './user-list.scss',
})
export class UserList implements OnInit {
  books: book[] = [];
  readonly states = ['planning', 'reading', 'completed', 'dropped'];
  readonly filterTabs = ['all', 'reading', 'planning', 'completed', 'dropped'];

  selectedBook: book | null = null;
  editPageRead = 0;
  editState = 'planning';
  confirmDelete = false;
  isSaving = false;
  isDeleting = false;
  linkCopied = false;

  filter = 'all';
  shelfQuery = '';
  sortBy: SortOption = 'updated-desc';

  constructor(
    private bookService: BookService,
    private cdr: ChangeDetectorRef,
    private notify: NotificationService,
    private userService: UserService
  ) {}

  ngOnInit(): void {
    this.getUserList(this.filter);
  }

  get filteredBooks(): book[] {
    const q = this.shelfQuery.trim().toLowerCase();
    const list = q
      ? this.books.filter(
          (b) =>
            (b.title || '').toLowerCase().includes(q) ||
            (b.authors || '').toLowerCase().includes(q)
        )
      : [...this.books];

    switch (this.sortBy) {
      case 'updated-desc':
        return list.sort((a, b) => this.toTime(b.updatedAt) - this.toTime(a.updatedAt));
      case 'added-desc':
        return list.sort((a, b) => this.toTime(b.createdAt) - this.toTime(a.createdAt));
      case 'added-asc':
        return list.sort((a, b) => this.toTime(a.createdAt) - this.toTime(b.createdAt));
      case 'progress-desc':
        return list.sort((a, b) => this.progressPercent(b) - this.progressPercent(a));
      case 'pages-desc':
        return list.sort((a, b) => (b.totalPage || 0) - (a.totalPage || 0));
      case 'title-asc':
        return list.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
      case 'rating-desc':
        return list.sort((a, b) => (Number(b.ratings) || 0) - (Number(a.ratings) || 0));
    }
  }

  private toTime(value?: string): number {
    if (!value) return 0;
    const ms = Date.parse(value);
    return Number.isNaN(ms) ? 0 : ms;
  }

  get editProgressInvalid(): boolean {
    if (!this.selectedBook) return false;
    if (this.editPageRead < 0) return true;
    return this.selectedBook.totalPage > 0 && this.editPageRead > this.selectedBook.totalPage;
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.selectedBook) {
      this.closeModal();
    }
  }

  getUserList(value: string): void {
    this.filter = value;
    this.bookService.getUserList(value).subscribe({
      next: (data: any) => {
        const items = data?.books || [];
        this.books = items.map((info: any) => ({
          id: info.ID,
          title: info.title,
          description: info.description,
          authors: info.authors,
          totalPage: info.totalPage,
          ratings: info.ratings,
          image: this.normalizeImageUrl(info.image),
          publishedDate: info.publishedDate,
          pageRead: info.PageRead,
          state: info.State,
          createdAt: info.CreatedAt,
          updatedAt: info.UpdatedAt,
        })) as book[];
        this.cdr.detectChanges();
      },
      error: () => {
        this.notify.show('Something went wrong!', 'error');
        this.cdr.detectChanges();
      },
    });
  }

  private normalizeImageUrl(url: string | undefined): string {
    if (!url) return '';
    return url.replace(/^http:\/\/books\.google\.com\//i, 'https://books.google.com/');
  }

  progressPercent(b: book): number {
    if (!b.totalPage || b.totalPage <= 0) return 0;
    return Math.min(100, Math.round(((b.pageRead || 0) / b.totalPage) * 100));
  }

  formatRating(rating: string | number | undefined): string {
    const num = Number(rating);
    if (!rating || Number.isNaN(num) || num <= 0) return '';
    return num.toFixed(1);
  }

  formatRelativeDate(iso?: string): string {
    const ms = this.toTime(iso);
    if (!ms) return '';
    const diffSec = Math.floor((Date.now() - ms) / 1000);
    if (diffSec < 60) return 'Just now';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 7) return `${diffDay}d ago`;
    return new Date(ms).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  onImgError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (img && !img.src.includes('noCover.png')) {
      img.src = 'assets/noCover.png';
    }
  }

  openModal(b: book): void {
    this.selectedBook = b;
    this.editPageRead = Number(b.pageRead) || 0;
    this.editState = b.state || 'planning';
    this.confirmDelete = false;
  }

  closeModal(): void {
    this.selectedBook = null;
    this.confirmDelete = false;
  }

  markFinished(): void {
    if (!this.selectedBook) return;
    if (this.selectedBook.totalPage > 0) {
      this.editPageRead = this.selectedBook.totalPage;
    }
    this.editState = 'completed';
  }

  update(b: book): void {
    if (this.editProgressInvalid || this.isSaving) return;

    this.isSaving = true;
    const nextState =
      b.totalPage > 0 && this.editPageRead >= b.totalPage ? 'completed' : this.editState;

    const payload: updateRequest = {
      pageRead: Number(this.editPageRead) || 0,
      state: nextState,
    };

    this.bookService.updateBook(payload, b.id).subscribe({
      next: () => {
        this.isSaving = false;
        this.closeModal();
        this.getUserList(this.filter);
        this.notify.show('Book Updated', 'success');
      },
      error: () => {
        this.isSaving = false;
        this.notify.show('Something went wrong', 'error');
        this.cdr.detectChanges();
      },
    });
  }

  delete(b: book): void {
    if (this.isDeleting) return;
    this.isDeleting = true;

    this.bookService.deleteBook(b.id).subscribe({
      next: () => {
        this.isDeleting = false;
        this.closeModal();
        this.getUserList(this.filter);
        this.notify.show('Book Removed', 'success');
      },
      error: () => {
        this.isDeleting = false;
        this.notify.show('Something Went Wrong', 'error');
        this.cdr.detectChanges();
      },
    });
  }

  async copyProfileLink(): Promise<void> {
    try {
      await this.userService.getProfileLink();
      this.linkCopied = true;
      this.notify.show('Share link copied!', 'success');
      this.cdr.detectChanges();
      setTimeout(() => {
        this.linkCopied = false;
        this.cdr.detectChanges();
      }, 2400);
    } catch {
      this.notify.show('Could not copy share link', 'error');
    }
  }
}
