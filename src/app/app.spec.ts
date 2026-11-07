import { TestBed } from '@angular/core/testing';
import { AppComponent } from './app';

describe('App', () => {
  it('should create the app', async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
    }).compileComponents();

    expect(AppComponent).toBeTruthy();
  });
});