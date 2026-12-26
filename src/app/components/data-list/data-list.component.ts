import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../services/data.service';
import { Data } from '../../models/data.model';
import { Term, GroupedByTerm } from '../../interfaces/data.interface';

declare const bootstrap: any;

@Component({
  selector: 'app-data-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './data-list.template.html',
  styleUrls: ['./data-list.css']
})
export class DataListComponent implements OnInit {
  dataList: Data[] = [];
  presidents: string[] = [];
  presidentCounts: Record<string, number> = {};
  groupedData: Record<string, Data[]> = {};
  chronologicallyGroupedData: { president: string; documents: Data[]; }[] = [];
  isLoading = false;
  error: string | null = null;

  // Pagination properties
  currentPage = 1;
  itemsPerPage = 10;
  totalPages = 1;

  // Filter properties
  selectedPresident: string = '';

  // Define presidential terms manually
  presidentialTerms: Term[] = [
    { president: "george-w-bush", name: "George W. Bush", start: "2001-01-20", end: "2005-01-20" },
    { president: "george-w-bush", name: "George W. Bush", start: "2005-01-20", end: "2009-01-20" },
    { president: "barack-obama", name: "Barack Obama", start: "2009-01-20", end: "2013-01-20" },
    { president: "barack-obama", name: "Barack Obama", start: "2013-01-20", end: "2017-01-20" },
    { president: "donald-trump", name: "Donald Trump", start: "2017-01-20", end: "2021-01-20" },
    { president: "joe-biden", name: "Joseph R. Biden Jr.", start: "2021-01-20", end: "2025-01-20" },
    { president: "donald-trump", name: "Donald Trump", start: "2025-01-20", end: "2029-01-20" } // hypothetical
  ];
  groupedByTerm: GroupedByTerm[] = [];

  showTrumpBanner = false;
  trumpSurpassDays = 0;
  private trumpBannerShown = false;
  private trumpBannerTimeout: any = null;

  private readonly TRUMP_IDENTIFIERS = [
    'donald-trump', 'donald trump', 'Donald Trump', 'donald_trump', 'Donald J. Trump', 'trump'
  ];
  private readonly BIDEN_TOTAL = 162;
  private readonly TRUMP_SECOND_TERM_START = new Date('2025-01-20');
  bannerHeight = 0;

  constructor(private dataService: DataService) {}

  ngOnInit() {
    this.loadData();
    // Calculate banner height after view init
    setTimeout(() => this.calculateBannerHeight(), 0);
  }

  private calculateBannerHeight() {
    if (!this.isBrowser()) return;
    
    const banner = document.querySelector('.trump-banner-slide');
    if (banner) {
      this.bannerHeight = banner.getBoundingClientRect().height;
      // Update the page-slide-down transform
      const pageContent = document.querySelector('.page-slide-down');
      if (pageContent) {
        (pageContent as HTMLElement).style.transform = `translateY(${this.bannerHeight}px)`;
      }
    }
  }

  // Get documents for a specific term with pagination
  getTermDocuments(term: GroupedByTerm): Data[] {
    let filteredDocs = term.documents;
    
    if (this.selectedPresident) {
      filteredDocs = filteredDocs.filter(doc => doc.president === this.selectedPresident);
    }

    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    return filteredDocs.slice(startIndex, startIndex + this.itemsPerPage);
  }

  // Get total pages for filtered data
  get totalFilteredPages(): number {
    let filteredData = this.dataList;
    
    if (this.selectedPresident) {
      filteredData = this.dataList.filter(item => item.president === this.selectedPresident);
    }

    return Math.ceil(filteredData.length / this.itemsPerPage);
  }

  // Get page numbers for pagination
  getPageNumbers(): number[] {
    const pages: number[] = [];
    const maxPagesToShow = 5;
    let startPage = Math.max(1, this.currentPage - Math.floor(maxPagesToShow / 2));
    let endPage = Math.min(this.totalFilteredPages, startPage + maxPagesToShow - 1);

    if (endPage - startPage + 1 < maxPagesToShow) {
      startPage = Math.max(1, endPage - maxPagesToShow + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }
    return pages;
  }

  // Handle page change
  onPageChange(page: number) {
    if (page >= 1 && page <= this.totalFilteredPages) {
      this.currentPage = page;
    }
  }

  // Handle president filter change
onPresidentFilterChange(president: string) {
  this.selectedPresident = president;
  this.currentPage = 1; // Reset to first page when filter changes
  
  // Close all accordion items
  const accordionItems = document.querySelectorAll('.accordion-collapse');
  accordionItems.forEach(item => {
    const bsCollapse = new bootstrap.Collapse(item, {
      toggle: false
    });
    bsCollapse.hide();
  });
}

  private getTrumpTotal(): number {
    let total = 0;
    for (const key of Object.keys(this.presidentCounts)) {
      if (this.TRUMP_IDENTIFIERS.some(id => key.toLowerCase().replace(/[^a-z]/g, '') === id.toLowerCase().replace(/[^a-z]/g, ''))) {
        total += this.presidentCounts[key];
      }
    }
    return total;
  }

  // Returns the latest Trump term object
  private getLatestTrumpTerm(): GroupedByTerm | undefined {
    // Find all terms for Trump
    const trumpTerms = this.groupedByTerm.filter(term =>
      this.TRUMP_IDENTIFIERS.some(id => term.president.toLowerCase().replace(/[^a-z]/g, '') === id.toLowerCase().replace(/[^a-z]/g, ''))
    );
    // Return the one with the latest start date
    return trumpTerms.sort((a, b) => new Date(b.start).getTime() - new Date(a.start).getTime())[0];
  }

  // Returns the count of Trump's orders in his latest term
  private getTrumpLatestTermTotal(): number {
    const latestTrumpTerm = this.getLatestTrumpTerm();
    if (!latestTrumpTerm) return 0;
    return latestTrumpTerm.documents.length;
  }

  private checkTrumpSurpass() {
    const trumpTotal = this.getTrumpLatestTermTotal();
    if (trumpTotal >= this.BIDEN_TOTAL) {
      if (this.trumpBannerTimeout) clearTimeout(this.trumpBannerTimeout);
      this.trumpBannerTimeout = setTimeout(() => {
        this.showTrumpBanner = true;
        // Find the 162nd order's publication date
        const latestTrumpTerm = this.getLatestTrumpTerm();
        if (latestTrumpTerm && latestTrumpTerm.documents.length >= this.BIDEN_TOTAL) {
          // Sort documents by publication date to ensure correct order
          const sortedDocs = [...latestTrumpTerm.documents].sort((a, b) => 
            new Date(a.publicationDate).getTime() - new Date(b.publicationDate).getTime()
          );
          const order162 = sortedDocs[this.BIDEN_TOTAL - 1];
          const order162Date = new Date(order162.publicationDate);
          const termStartDate = new Date('2025-01-20');
          const diffTime = order162Date.getTime() - termStartDate.getTime();
          this.trumpSurpassDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
          
          // Debug logging
          console.log('Term start date:', termStartDate);
          console.log('Order 162 date:', order162Date);
          console.log('Days difference:', this.trumpSurpassDays);
          console.log('Order 162 details:', order162);
        }
        if (!this.trumpBannerShown) {
          this.trumpBannerShown = true;
          setTimeout(() => this.launchFireworks(), 600); // Wait for slide-in
        }
        // Recalculate banner height after banner is shown
        if (this.isBrowser()) {
          setTimeout(() => this.calculateBannerHeight(), 100);
        }
      }, 1000);
    } else {
      if (this.trumpBannerTimeout) clearTimeout(this.trumpBannerTimeout);
      this.showTrumpBanner = false;
      this.trumpBannerShown = false;
      // Reset transform when banner is hidden
      if (this.isBrowser()) {
        const pageContent = document.querySelector('.page-slide-down');
        if (pageContent) {
          (pageContent as HTMLElement).style.transform = 'translateY(0)';
        }
      }
    }
  }

  isBrowser(): boolean {
    return typeof window !== 'undefined' && typeof document !== 'undefined';
  }

  async launchFireworks() {
    if (!this.isBrowser()) return;
    const confetti = (await import('canvas-confetti')).default;
    const duration = 2 * 1000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 9999 };
    function randomInRange(min: number, max: number) {
      return Math.random() * (max - min) + min;
    }
    const interval = setInterval(async () => {
      const timeLeft = animationEnd - Date.now();
      if (timeLeft <= 0) {
        clearInterval(interval);
        setTimeout(() => this.launchLogoConfetti(), 400);
        return;
      }
      confetti({
        ...defaults,
        particleCount: 50,
        origin: {
          x: randomInRange(0.1, 0.9),
          y: Math.random() * 0.4
        }
      });
    }, 250);
  }

  async launchLogoConfetti() {
    if (!this.isBrowser()) return;
    const confetti = (await import('canvas-confetti')).default;
    const logo = document.getElementById('main-logo');
    if (!logo) return;
    const rect = logo.getBoundingClientRect();
    const x = (rect.left + rect.right) / 2 / window.innerWidth;
    const y = (rect.top + rect.bottom) / 2 / window.innerHeight;
    confetti({
      particleCount: 120,
      angle: 90,
      spread: 70,
      startVelocity: 45,
      origin: { x, y },
      zIndex: 9999,
      scalar: 1.2
    });
  }

  async triggerConfetti() {
    if (!this.isBrowser()) return;
    const confetti = (await import('canvas-confetti')).default;
    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 },
      startVelocity: 45,
      scalar: 1.1
    });
  }

  loadData() {
    this.isLoading = true;
    this.error = null;
    this.dataService.getAllData().subscribe({
      next: (data) => {
        this.dataList = data;
        this.presidents = Array.from(new Set(data.map(item => item.president)));
        this.presidentCounts = this.countByPresidentIdentifier(data);
        this.groupedData = this.groupByPresidentAndSortByDate(data);
        this.chronologicallyGroupedData = this.groupChronologicallyByPresident(data);
        this.groupedByTerm = this.groupDocsByPublicationDateTerm(data);
        this.currentPage = 1;
        this.isLoading = false;
        this.checkTrumpSurpass();
      },
      error: (error) => {
        console.error('Error loading data:', error);
        this.error = 'Failed to load data. Please try again later.';
        this.isLoading = false;
      }
    });
  }

  fetchData() {
    this.isLoading = true;
    this.error = null;
    this.dataService.fetchData().subscribe({
      next: (data) => {
        this.dataList = data;
        this.presidents = Array.from(new Set(data.map(item => item.president)));
        this.presidentCounts = this.countByPresidentIdentifier(data);
        this.groupedData = this.groupByPresidentAndSortByDate(data);
        this.chronologicallyGroupedData = this.groupChronologicallyByPresident(data);
        this.groupedByTerm = this.groupDocsByPublicationDateTerm(data);
        this.currentPage = 1;
        this.isLoading = false;
        this.checkTrumpSurpass();
      },
      error: (error) => {
        console.error('Error fetching data:', error);
        this.error = 'Failed to fetch data. Please try again later.';
        this.isLoading = false;
      }
    });
  }

  countByPresidentIdentifier(docs: Data[]): Record<string, number> {
    const counts: Record<string, number> = {};
  
    for (const doc of docs) {
      const id = doc.president;
      counts[id] = (counts[id] || 0) + 1;
    }
   
    return counts;
  }

  groupByPresidentAndSortByDate(docs: Data[]): Record<string, Data[]> {
    const grouped: Record<string, Data[]> = {};
  
    // Group documents by president.identifier
    for (const doc of docs) {
      const id = doc.president;
      if (!grouped[id]) {
        grouped[id] = [];
      }
      grouped[id].push(doc);
    }
  
    // Sort each group by publication_date ascending
    for (const id in grouped) {
      grouped[id].sort((a, b) => 
        new Date(a.publicationDate).getTime() - new Date(b.publicationDate).getTime()
      );
    }
  
    return grouped;
  }

  groupChronologicallyByPresident(docs: Data[]): { president: string, documents: Data[] }[] {
    // Sort all documents by publication date
    const sortedDocs = [...docs].sort((a, b) => b.publicationDate.toString().localeCompare(a.publicationDate.toString()));
  
    // Map of president.identifier => list of documents
    const presidentGroups = new Map<string, Data[]>();
    const result: { president: string; documents: Data[] }[] = [];
  
    for (const doc of sortedDocs) {
      const pid = doc.president;
  
      // If we haven't seen this president in this chronological order yet, start a new group
      if (!presidentGroups.has(pid)) {
        presidentGroups.set(pid, []);
        result.push({ president: pid, documents: presidentGroups.get(pid)! });
      }
  
      presidentGroups.get(pid)!.push(doc);
    }
  
    return result;
  }

  groupDocsByPublicationDateTerm(docs: Data[]): GroupedByTerm[] {
    const groups: GroupedByTerm[] = [];
  
    for (const term of this.presidentialTerms) {
      const termStart = new Date(term.start);
      const termEnd = new Date(term.end);
  
      const documentsInTerm = docs.filter(doc => {
        const pubDate = new Date(doc.publicationDate);
        return pubDate >= termStart && pubDate < termEnd;
      }).sort((a, b) => new Date(b.publicationDate).getTime() - new Date(a.publicationDate).getTime());
  
      if (documentsInTerm.length > 0) {
        groups.push({
          termLabel: `${term.name} (${term.start} – ${term.end})`,
          president: term.president,
          presidentName: term.name,
          name: term.name,
          start: term.start,
          end: term.end,
          documents: documentsInTerm
        });
      }
    }

     // Second pass to reassign misfiled documents based on president
  for (let i = 1; i < groups.length; i++) {
    const currentGroup = groups[i];
    const previousGroup = groups[i - 1];
    if(previousGroup.president !== currentGroup.president){
    const misfiledDocs = currentGroup.documents.filter(doc => doc.president === previousGroup.presidentName);
    if (misfiledDocs.length > 0) {
      // Remove misfiled docs from current group
      currentGroup.documents = currentGroup.documents.filter(doc => doc.president !== previousGroup.presidentName);
      // Add to previous group
      previousGroup.documents.push(...misfiledDocs);
      // Optional: re-sort previous group if order matters
      previousGroup.documents.sort((a, b) => new Date(a.publicationDate).getTime() - new Date(b.publicationDate).getTime());
    }
  }
  }
  groups.sort((a, b) => new Date(b.start).getTime() - new Date(a.start).getTime());
    return groups;
  }

  getFirstOrderDate(documents: Data[]): Date {
    if (documents.length === 0) return new Date();
    return new Date(Math.min(...documents.map(doc => new Date(doc.publicationDate).getTime())));
  }

  getLastOrderDate(documents: Data[]): Date {
    if (documents.length === 0) return new Date();
    return new Date(Math.max(...documents.map(doc => new Date(doc.publicationDate).getTime())));
  }

} 