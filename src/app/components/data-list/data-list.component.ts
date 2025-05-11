import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataService } from '../../services/data.service';
import { Data } from '../../models/data.model';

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

  constructor(private dataService: DataService) {}

  ngOnInit() {
    this.loadData();
  }

  loadData() {
    this.dataService.getAllData().subscribe({
      next: (data) => {
        this.dataList = data;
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
      },
      error: (error) => {
        console.error('Error fetching data:', error);
      }
    });
  }
} 