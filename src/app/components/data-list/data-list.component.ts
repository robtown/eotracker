import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataService } from '../../services/data.service';
import { Data } from '../../models/data.model';
import { Term, GroupedByTerm } from '../../interfaces/data.interface';

@Component({
  selector: 'app-data-list',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="container mt-4">
      <div class="row mb-4">
        <div class="col">
          <button class="btn btn-primary" (click)="fetchData()">Fetch Latest Executive Orders</button>
        </div>
      </div>
      <div class="row mb-4">
        <div class="col">
          <div class="card">
            <div class="card-body">
              <h5 class="card-title">Presidential Executive Orders By Term</h5>
              <div class="list-group">
                <div *ngFor="let term of groupedByTerm" class="list-group-item list-group-item-action">
                  {{ term.termLabel }} <span class="badge bg-primary">{{ term.documents.length }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="row">
        <div class="col-md-6 mb-4" *ngFor="let item of dataList">
          <div class="card h-100">
            <div class="card-header">{{ item.president }}</div>
            <div class="card-body">
              <h5 class="card-title">{{ item.title }}</h5>
              <p class="card-text">{{ item.description }}</p>
              <p class="card-text"><small class="text-muted">Document Number: {{ item.documentNumber }}</small></p>
              <p class="card-text"><small class="text-muted">Type: {{ item.documentType }}</small></p>
              <p class="card-text"><small class="text-muted">Published: {{ item.publicationDate | date }}</small></p>
              <p class="card-text"><small class="text-muted">Agencies: {{ item.agencyNames.join(', ') }}</small></p>
              <a *ngIf="item.url" [href]="item.url" target="_blank" class="btn btn-link">View Document</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .card {
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .card-title {
      font-size: 1.1rem;
      font-weight: 600;
    }
    .card-text {
      font-size: 0.9rem;
    }
  `]
})
export class DataListComponent implements OnInit {
  dataList: Data[] = [];
  presidents: string[] = [];
  presidentCounts: Record<string, number> = {};
  groupedData: Record<string, Data[]> = {};
  chronologicallyGroupedData: { president: string; documents: Data[]; }[] = [];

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

  constructor(private dataService: DataService) {}

  ngOnInit() {
    this.loadData();
  }

  loadData() {
    this.dataService.getAllData().subscribe({
      next: (data) => {
        this.dataList = data;
        this.presidents = Array.from(new Set(data.map(item => item.president)));
        this.presidentCounts = this.countByPresidentIdentifier(data);
        this.groupedData = this.groupByPresidentAndSortByDate(data);
        this.chronologicallyGroupedData = this.groupChronologicallyByPresident(data);
        this.groupedByTerm = this.groupDocsByPublicationDateTerm(data);
      },
      error: (error) => {
        console.error('Error loading data:', error);
      }
    });
  }

  fetchData() {
    this.dataService.fetchData().subscribe({
      next: (data) => {
        this.dataList = data;
        this.presidents = Array.from(new Set(data.map(item => item.president)));
        this.presidentCounts = this.countByPresidentIdentifier(data);
        this.groupedData = this.groupByPresidentAndSortByDate(data);
        this.chronologicallyGroupedData = this.groupChronologicallyByPresident(data);
        this.groupedByTerm = this.groupDocsByPublicationDateTerm(data);
      },
      error: (error) => {
        console.error('Error fetching data:', error);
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
    const sortedDocs = [...docs].sort((a, b) => a.publicationDate.toString().localeCompare(b.publicationDate.toString()));
  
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
      const documentsInTerm = docs.filter(doc => {
        return new Date(doc.publicationDate) >= new Date(term.start) && new Date(doc.publicationDate) < new Date(term.end);
      }).sort((a, b) => new Date(a.publicationDate).getTime() - new Date(b.publicationDate).getTime());
  
      if (documentsInTerm.length > 0) {
        groups.push({
          termLabel: `${term.name} (${term.start} – ${term.end})`,
          president: term.president,
          name: term.name,
          start: term.start,
          end: term.end,
          documents: documentsInTerm
        });
      }
    }
  
    return groups;
  }
} 