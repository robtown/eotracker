import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Data } from '../models/data.model';

@Injectable({
  providedIn: 'root'
})
export class DataService {
  private apiUrl = 'http://localhost:3000/api/data';

  constructor(private http: HttpClient) { }

  getAllData(): Observable<Data[]> {
    return this.http.get<Data[]>(this.apiUrl);
  }

  fetchData(): Observable<Data[]> {
    return this.http.post<Data[]>(`${this.apiUrl}/fetch`, {});
  }

  createData(data: Data): Observable<Data> {
    return this.http.post<Data>(this.apiUrl, data);
  }
} 