import {
  Component,
  Input,
  Output,
  EventEmitter,
  ElementRef,
  ViewChild,
  OnDestroy,
  NgZone,
} from '@angular/core';

@Component({
  selector: 'app-component-timeslider',
  templateUrl: './timeslider.component.html',
  styleUrl: './timeslider.component.scss',
})
export class TimesliderComponent implements OnDestroy {
  @ViewChild('track') trackRef!: ElementRef<HTMLDivElement>;

  @Input() set duration(val: number) {
    this._duration = val || 0;
  }
  @Input() set currentTime(val: number) {
    if (!this.isDragging) {
      this._currentTime = val || 0;
    }
  }

  @Output() seek = new EventEmitter<number>();

  _duration = 0;
  _currentTime = 0;
  
  isDragging = false;

  private boundMouseMove = this.onMouseMove.bind(this);
  private boundMouseUp = this.onMouseUp.bind(this);

  constructor(private ngZone: NgZone) {}

  get progress(): number {
    if (!this._duration) return 0;
    return (this._currentTime / this._duration) * 100;
  }

  get currentFormatted(): string {
    return this.format(this._currentTime);
  }

  get durationFormatted(): string {
    return this.format(this._duration);
  }

  private format(seconds: number): string {
    const s = Math.floor(seconds);
    const m = Math.floor(s / 60);
    const h = Math.floor(m / 60);
    const ss = String(s % 60).padStart(2, '0');
    const mm = String(m % 60).padStart(2, '0');
    return h > 0 ? `${h}:${mm}:${ss}` : `${m}:${ss}`;
  }

  onTrackClick(event: MouseEvent): void {
    this.seekFromEvent(event);
  }

  onMouseDown(event: MouseEvent): void {
    event.preventDefault();
    this.isDragging = true;
    this.ngZone.runOutsideAngular(() => {
      window.addEventListener('mousemove', this.boundMouseMove);
      window.addEventListener('mouseup', this.boundMouseUp);
    });
  }

  onTouchStart(event: TouchEvent): void {
    event.preventDefault();
    this.isDragging = true;
    this.ngZone.runOutsideAngular(() => {
      window.addEventListener('touchmove', this.boundMouseMove as any);
      window.addEventListener('touchend', this.boundMouseUp as any);
    });
  }

  private onMouseMove(event: MouseEvent | TouchEvent): void {
    this.ngZone.run(() => this.seekFromEvent(event));
  }

  private onMouseUp(event: MouseEvent | TouchEvent): void {
    this.ngZone.run(() => {
      this.seekFromEvent(event);
      this.isDragging = false;
      window.removeEventListener('mousemove', this.boundMouseMove);
      window.removeEventListener('mouseup', this.boundMouseUp);
      window.removeEventListener('touchmove', this.boundMouseMove as any);
      window.removeEventListener('touchend', this.boundMouseUp as any);
    });
  }

  private seekFromEvent(event: MouseEvent | TouchEvent): void {
    const rect = this.trackRef.nativeElement.getBoundingClientRect();
    const touch = event instanceof MouseEvent ? null : event.touches[0] ?? event.changedTouches[0];
    const clientX = event instanceof MouseEvent ? event.clientX : touch?.clientX ?? 0;
    const ratio = Math.min(Math.max((clientX - rect.left) / rect.width, 0), 1);
    this._currentTime = ratio * this._duration;
    this.seek.emit(this._currentTime);
  }

  ngOnDestroy(): void {
    window.removeEventListener('mousemove', this.boundMouseMove);
    window.removeEventListener('mouseup', this.boundMouseUp);
    window.removeEventListener('touchmove', this.boundMouseMove as any);
    window.removeEventListener('touchend', this.boundMouseUp as any);
  }
}