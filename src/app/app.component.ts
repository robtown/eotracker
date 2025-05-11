import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { DataListComponent } from './components/data-list/data-list.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [DataListComponent],
  template: `

    <app-data-list></app-data-list>
  `,
  styles: []
})
export class AppComponent {
  title = 'eotracker';
}
