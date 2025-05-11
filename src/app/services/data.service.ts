import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { Data } from '../models/data.model';

@Injectable({
  providedIn: 'root'
})
export class DataService {
  private federalRegisterApiUrl = 'https://www.federalregister.gov/api/v1/documents.json';

  constructor(private http: HttpClient) { }

  getAllData(): Observable<Data[]> {
    return this.fetchData();
  }

  fetchData(): Observable<Data[]> {
    const params = {
      per_page: '1000',
      order: 'newest',
      'conditions[publication_date][gte]': '2000-01-21',
      'conditions[type][]': 'PRESDOCU',
      'conditions[presidential_document_type][]': 'executive_order',
      'fields[]': ['title', 'html_url', 'publication_date', 'president', 'document_number', 'executive_order_number', 'disposition_notes', 'abstract', 'agencies']
    };

    return this.http.get<any>(this.federalRegisterApiUrl, { params }).pipe(
      map(response => {
        if (!response.results) {
          throw new Error('Invalid response from Federal Register API');
        }

        return response.results.map((doc: any) => ({
          title: doc.title,
          description: doc.abstract || '',
          documentNumber: doc.document_number,
          president: doc.president.name,
          executiveOrderNumber: doc.executive_order_number,
          dispositionNotes: doc.disposition_notes,
          documentType: 'Executive Order',
          publicationDate: new Date(doc.publication_date),
          agencyNames: doc.agencies?.map((agency: { name: string }) => agency.name) || [],
          url: doc.html_url
        }));
      })
    );
  }

  createData(data: Data): Observable<Data> {
    // Since we're not using a backend, we'll just return the data
    return new Observable(subscriber => {
      subscriber.next(data);
      subscriber.complete();
    });
  }
} 