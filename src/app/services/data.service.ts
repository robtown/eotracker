import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, EMPTY, expand, map, reduce } from 'rxjs';
import { Data } from '../models/data.model';

interface FederalRegisterDocument {
  title: string;
  html_url: string;
  publication_date: string;
  president: { name: string };
  document_number: string;
  executive_order_number: number;
  disposition_notes: string;
  abstract: string;
  agencies?: { name: string }[];
}

interface FederalRegisterResponse {
  count: number;
  total_pages: number;
  next_page_url?: string;
  results?: FederalRegisterDocument[];
}

@Injectable({
  providedIn: 'root'
})
export class DataService {
  private federalRegisterApiUrl = 'https://www.federalregister.gov/api/v1/documents.json';
  private readonly pageSize = 1000;

  constructor(private http: HttpClient) { }

  getAllData(): Observable<Data[]> {
    return this.fetchData();
  }

  fetchData(): Observable<Data[]> {
    return this.fetchPage(1).pipe(
      expand((response, index) => {
        const currentPage = index + 1;
        const totalPages = response.total_pages || 1;
        return currentPage < totalPages ? this.fetchPage(currentPage + 1) : EMPTY;
      }),
      reduce((documents, response) => {
        if (!response.results) {
          throw new Error('Invalid response from Federal Register API');
        }
        return documents.concat(response.results);
      }, [] as FederalRegisterDocument[]),
      map(results => results
        .map(doc => this.mapDocument(doc))
        .filter(doc => doc.president !== 'William J. Clinton'))
    );
  }

  createData(data: Data): Observable<Data> {
    // Since we're not using a backend, we'll just return the data
    return new Observable(subscriber => {
      subscriber.next(data);
      subscriber.complete();
    });
  }

  private fetchPage(page: number): Observable<FederalRegisterResponse> {
    const params = {
      page: String(page),
      per_page: String(this.pageSize),
      order: 'newest',
      'conditions[publication_date][gte]': '2001-01-20',
      'conditions[type][]': 'PRESDOCU',
      'conditions[presidential_document_type][]': 'executive_order',
      'fields[]': ['title', 'html_url', 'publication_date', 'president', 'document_number', 'executive_order_number', 'disposition_notes', 'abstract', 'agencies']
    };

    return this.http.get<FederalRegisterResponse>(this.federalRegisterApiUrl, { params }).pipe(
      map(response => {
        if (!response.results) {
          throw new Error('Invalid response from Federal Register API');
        }
        return response;
      })
    );
  }

  private mapDocument(doc: FederalRegisterDocument): Data {
    return {
      title: doc.title,
      description: doc.abstract || '',
      documentNumber: doc.document_number,
      president: doc.president.name,
      dispositionNotes: doc.disposition_notes,
      documentType: 'Executive Order',
      publicationDate: new Date(doc.publication_date),
      agencyNames: doc.agencies?.map((agency: { name: string }) => agency.name) || [],
      url: doc.html_url
    };
  }
}
