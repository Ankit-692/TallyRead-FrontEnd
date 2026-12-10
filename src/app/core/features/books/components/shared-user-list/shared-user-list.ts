import { ChangeDetectorRef, Component, HostListener, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BookService } from '../../../../services/book-service';
import { book } from '../../../../models/book.Interface';
import { NotificationService } from '../../../../services/notification-service';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-shared-user-list',
  imports: [FormsModule, CommonModule, RouterLink],
  templateUrl: './shared-user-list.html',
  styleUrl: './shared-user-list.scss',
})
export class SharedUserList implements OnInit {
  books: book[] = [];
  readonly filterTabs = ['all', 'reading', 'planning', 'completed', 'dropped'];

  userId = '';
  userName = '';
  selectedBook: book | null = null;
  filter = 'all';
  shelfQuery = '';

  constructor(
    private route: ActivatedRoute,
    private bookService: BookService,
    private notify: NotificationService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.userId = this.route.snapshot.paramMap.get('userId') || '';
    this.bookService.getSharedUserBooks(this.userId).subscribe({
      next: (data: any) => {
        this.userName = data?.userName || '';
        const items = data?.books || [];
        this.books = items.map((info: any) => ({
          id: info.ID,
          title: info.title,
          description: info.description,
          authors: info.authors,
          totalPage: info.totalPage,
          ratings: info.ratings,
          image: (info.image || '').replace(/^http:\/\/books\.google\.com\//i, 'https://books.google.com/'),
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

  get filteredBooks(): book[] {
    const q = this.shelfQuery.trim().toLowerCase();
    return this.books.filter((b) => {
      const matchesStatus =
        this.filter === 'all' || (b.state || '').toLowerCase() === this.filter;
      const matchesQuery =
        !q ||
        (b.title || '').toLowerCase().includes(q) ||
        (b.authors || '').toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.selectedBook) {
      this.closeModal();
    }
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

  onImgError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (img && !img.src.includes('noCover.png')) {
      img.src = 'assets/noCover.png';
    }
  }

  openModal(b: book): void {
    this.selectedBook = b;
  }

  closeModal(): void {
    this.selectedBook = null;
  }
}
