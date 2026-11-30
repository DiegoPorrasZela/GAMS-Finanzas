import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  selector: 'app-acerca',
  templateUrl: './acerca.html',
})
export class Acerca {
  protected readonly tecnologias = [
    'Angular',
    'Tailwind CSS',
    'Java 21',
    'Spring Boot',
    'Spring Security + JWT',
    'PostgreSQL',
    'API Frankfurter',
  ];
}
