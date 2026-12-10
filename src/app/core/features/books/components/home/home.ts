import { ChangeDetectorRef, Component, HostListener, OnInit } from '@angular/core';
import { BookService } from '../../../../services/book-service';
import { AuthService } from '../../../../services/auth-service';
import { FormsModule } from '@angular/forms';
import { book } from '../../../../models/book.Interface';
import { CommonModule } from '@angular/common';
import { NotificationService } from '../../../../services/notification-service';
import { RouterLink } from '@angular/router';

interface CuratedShelf {
  title: string;
  subtitle: string;
  query: string;
  accent: string;
  tint: string;
}

@Component({
  selector: 'app-home',
  imports: [FormsModule, CommonModule, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home implements OnInit {
  books: book[] = [];
  userBooks: book[] = [];
  selectedBook: book | null = null;
  editingBook: book | null = null;
  editPageRead = 0;
  editState = 'reading';
  readonly bookStates = ['planning', 'reading', 'completed', 'dropped'];
  searchQuery = '';
  lastQuery = '';
  hasSearched = false;
  isSearching = false;
  isAdding = false;
  isSavingProgress = false;

  readonly curatedShelves: CuratedShelf[] = [
    {
      title: 'Cozy & Literary',
      subtitle: 'Warm stories, quiet towns & timeless prose',
      query: 'subject:fiction classic',
      accent: '#595096',
      tint: '#f2effa',
    },
    {
      title: 'Worlds & Wonder',
      subtitle: 'Mythic realms, folklore & epic journeys',
      query: 'subject:fantasy',
      accent: '#d96b4e',
      tint: '#fdf1ec',
    },
    {
      title: 'Midnight Mysteries',
      subtitle: 'Clever detectives, secrets & slow burns',
      query: 'subject:mystery',
      accent: '#3e6e7d',
      tint: '#edf5f7',
    },
    {
      title: 'Curious Minds',
      subtitle: 'Nature, cosmos, psychology & essays',
      query: 'subject:science',
      accent: '#467d5e',
      tint: '#eef6f1',
    },
    {
      title: 'Lives & Letters',
      subtitle: 'Memoirs, history & human stories',
      query: 'subject:biography history',
      accent: '#c48d36',
      tint: '#fbf5e8',
    },
    {
      title: 'Distant Stars',
      subtitle: 'Speculative futures & starlit adventures',
      query: 'subject:science fiction',
      accent: '#7a5582',
      tint: '#f7eff8',
    },
  ];

  readonly quickTopics = ['Fiction', 'Fantasy', 'Mystery', 'Sci-Fi', 'Poetry', 'Memoir'];

  constructor(
    private bookService: BookService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef,
    private notify: NotificationService
  ) {}

  ngOnInit(): void {
    this.loadUserShelf();
  }

  get username(): string {
    return this.authService.currentUser()?.username || '';
  }

  get greeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }

  get readingBooks(): book[] {
    return this.userBooks.filter((b) => b.state === 'reading');
  }

  get planningBooks(): book[] {
    return this.userBooks.filter((b) => b.state === 'planning');
  }

  get completedCount(): number {
    return this.userBooks.filter((b) => b.state === 'completed').length;
  }

  get totalPagesRead(): number {
    return this.userBooks.reduce((sum, b) => sum + (Number(b.pageRead) || 0), 0);
  }

  get spotlightBook(): book | null {
    return this.readingBooks[0] || this.planningBooks[0] || null;
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.editingBook) {
      this.closeProgressModal();
    } else if (this.selectedBook) {
      this.closeModal();
    }
  }

  loadUserShelf(): void {
    this.bookService.getUserList('all').subscribe({
      next: (data: any) => {
        const items = data?.books || [];
        this.userBooks = items
          .map((info: any) => ({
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
          }))
          .sort((a: book, b: book) => {
            const tb = Date.parse(b.updatedAt || '') || 0;
            const ta = Date.parse(a.updatedAt || '') || 0;
            return tb - ta;
          });
        this.cdr.detectChanges();
      },
      error: () => {
        // Silent on initial load if shelf fetch fails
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

  isInShelf(b: book): boolean {
    const title = (b.title || '').trim().toLowerCase();
    return !!title && this.userBooks.some((ub) => (ub.title || '').trim().toLowerCase() === title);
  }

  formatRating(rating: string | number | undefined): string {
    const num = Number(rating);
    if (!rating || Number.isNaN(num) || num <= 0) return '';
    return num.toFixed(1);
  }

  formatYear(dateStr: string | undefined): string {
    if (!dateStr) return '—';
    const match = String(dateStr).match(/\d{4}/);
    return match ? match[0] : dateStr;
  }

  openProgressModal(b: book, event?: Event): void {
    event?.stopPropagation();
    this.editingBook = b;
    this.editPageRead = Number(b.pageRead) || 0;
    this.editState = b.state || 'reading';
  }

  closeProgressModal(): void {
    this.editingBook = null;
  }

  get editProgressInvalid(): boolean {
    if (!this.editingBook) return false;
    if (this.editPageRead < 0) return true;
    return this.editingBook.totalPage > 0 && this.editPageRead > this.editingBook.totalPage;
  }

  markEditCompleted(): void {
    if (!this.editingBook) return;
    if (this.editingBook.totalPage > 0) {
      this.editPageRead = this.editingBook.totalPage;
    }
    this.editState = 'completed';
  }

  saveProgress(): void {
    if (!this.editingBook || this.editProgressInvalid || this.isSavingProgress) return;

    this.isSavingProgress = true;
    const nextState =
      this.editingBook.totalPage > 0 && this.editPageRead >= this.editingBook.totalPage
        ? 'completed'
        : this.editState;

    this.bookService
      .updateBook({ pageRead: Number(this.editPageRead) || 0, state: nextState }, this.editingBook.id)
      .subscribe({
        next: () => {
          this.isSavingProgress = false;
          this.closeProgressModal();
          this.loadUserShelf();
          this.notify.show('Bookmark updated!', 'success');
        },
        error: () => {
          this.isSavingProgress = false;
          this.notify.show('Could not update bookmark', 'error');
          this.cdr.detectChanges();
        },
      });
  }

  openModal(b: book): void {
    this.selectedBook = b;
  }

  closeModal(): void {
    this.selectedBook = null;
  }

  quickSearch(query: string, label?: string): void {
    this.searchQuery = label || query;
    this.searchBook(query, label || query);
  }

  clearSearch(): void {
    this.searchQuery = '';
    this.lastQuery = '';
    this.books = [];
    this.hasSearched = false;
  }

  onImgError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (img && !img.src.includes('noCover.png')) {
      img.src = 'assets/noCover.png';
    }
  }

  searchBook(userInput: string, displayLabel?: string): void {
    const query = userInput.trim();
    if (!query || this.isSearching) return;

    this.lastQuery = displayLabel || query;
    this.isSearching = true;

    this.bookService.searchBooks(query).subscribe({
      next: (data: book[]) => {
        this.books = Array.isArray(data) ? data : [];
        this.hasSearched = true;
        this.isSearching = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isSearching = false;
        if (err.status === 429) {
          this.notify.show(err?.error?.error || 'Too many requests, please wait.', 'info');
        } else {
          this.notify.show('Something Went Wrong! Try Again', 'error');
        }
        this.cdr.detectChanges();
      },
    });
  }

  addToLibrary(b: book): void {
    if (this.isAdding) return;

    this.isAdding = true;
    const payload: book = {
      ...b,
      state: 'planning',
      ratings: String(b.ratings ?? ''),
    };

    this.bookService.addBook(payload).subscribe({
      next: () => {
        this.isAdding = false;
        this.closeModal();
        this.notify.show('Book Added Successfully!', 'success');
        this.loadUserShelf();
      },
      error: (err: any) => {
        this.isAdding = false;
        if (err.status === 409) {
          this.closeModal();
          this.notify.show('Book Already Exists', 'info');
        } else {
          this.notify.show('Something Went Wrong!', 'error');
        }
        this.cdr.detectChanges();
      },
    });
  }
}
