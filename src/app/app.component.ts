import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { DataListComponent } from './components/data-list/data-list.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, DataListComponent],
  template: `
    <nav class="navbar navbar-expand-lg navbar-dark bg-dark">
      <div class="container">
        <a class="navbar-brand" href="#">EOTracker</a>
      </div>
    </nav>
    <app-data-list></app-data-list>
  `,
  styles: []
})
export class AppComponent {
  title = 'eotracker';
}
