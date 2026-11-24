import { Component, OnInit, AfterViewInit, Input, ElementRef, ViewChild, forwardRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import {
  PhoneNumberUtil,
  PhoneNumberFormat,
  PhoneNumberType,
  AsYouTypeFormatter,
  PhoneNumber,
} from 'google-libphonenumber';
import twemoji from 'twemoji';

export interface PhoneValue {
  valid: boolean;
  country: string;
  countryCode: string;
  nationalNumber: string;
  e164: string;
}

@Component({
  selector: 'app-component-phone',
  imports: [CommonModule],
  templateUrl: './phone.component.html',
  styleUrls: ['./phone.component.scss'],
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => PhoneComponent), multi: true },
  ],
})
export class PhoneComponent implements OnInit, AfterViewInit, ControlValueAccessor {
  private phoneUtil = PhoneNumberUtil.getInstance();
  private formatter?: AsYouTypeFormatter;

  @ViewChild('phoneInput', { static: true }) phoneInput!: ElementRef<HTMLInputElement>;

  @Input() country: string = 'CA';
  
  dialCode: string = '+1';
  flagEmoji: string = '';
  value: string = '';
  formatted: string = '';
  placeholder: string = '';
  disabled: boolean = false;
  selectCountry: boolean = false;

  regions: { code: string; name: string; dialCode: string; flag: string }[] = [];

  private onChange: (value: string) => void = () => {};
  onTouched: () => void = () => {};

  constructor(private elRef: ElementRef) {}

  ngOnInit(): void {
    this.buildRegionList();

    this.updateCountry(this.country);
  }

  ngAfterViewInit(): void {
    twemoji.parse(this.elRef.nativeElement, {
      folder: 'svg',
      ext: '.svg',
    });
  }

  // ---------- ControlValueAccessor ----------

  writeValue(value: string | null): void {
    if (!value) {
      this.value = '';
      this.formatted = '';
      if (this.phoneInput) this.phoneInput.nativeElement.value = '';
      return;
    }

    try {
      const number = this.phoneUtil.parse(value, this.country);
      const region = this.phoneUtil.getRegionCodeForNumber(number) || this.country;
      this.setValue(region, number.getNationalNumber()?.toString() ?? '');
    } catch {
      this.setValue(this.country, value);
    }
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  private emit(): void {
    const result = this.getValue();
    this.onChange(result.valid ? result.e164 : '');
  }

  // ---------- Regions ----------

  private buildRegionList(): void {
    try {
      const regionSet = this.phoneUtil.getSupportedRegions();

      const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });

      this.regions = Array.from(regionSet)
        .map((region) => ({
          code: region,
          name: regionNames.of(region) || region,
          dialCode: '+' + this.phoneUtil.getCountryCodeForRegion(region),
          flag: this.getFlagEmoji(region),
        }))
        .sort((a, b) => a.name.localeCompare(b.name));
    } catch (err) {
      console.error('Failed to build region map', err);

      this.regions = [];
    }
  }

  updateCountry(iso: string) {
    this.country = iso.toUpperCase();

    this.flagEmoji = this.getFlagEmoji(iso);

    try {
      const code = this.phoneUtil.getCountryCodeForRegion(iso);

      this.dialCode = `+${code}`;

      this.formatter = new AsYouTypeFormatter(this.country);

      this.updatePlaceholder();

      if (this.value) {
        this.formatCellphone();
      }
    } catch {
      this.dialCode = '+';
      this.placeholder = 'Enter phone number';
    }
  }

  private updatePlaceholder(): void {
    try {
      const example = this.phoneUtil.getExampleNumberForType(this.country, PhoneNumberType.MOBILE);

      this.placeholder = this.phoneUtil.format(example, PhoneNumberFormat.NATIONAL);
    } catch {
      this.placeholder = 'Enter phone number';
    }
  }

  // ---------- Input ----------

  onInput(e: Event) {
    const input = e.target as HTMLInputElement;

    this.value = input.value.replace(/[^\d]/g, '');

    this.formatCellphone();

    input.value = this.formatted;

    this.emit();
  }

  private formatCellphone(): void {
    if (!this.formatter) {
      this.formatter = new AsYouTypeFormatter(this.country);
    }

    this.formatter.clear();

    let formatted = '';

    for (const ch of this.value) {
      formatted = this.formatter.inputDigit(ch);
    }

    this.formatted = formatted;
  }

  private setValue(country: string, rawNumber: string) {
    this.updateCountry(country);

    this.value = rawNumber.replace(/[^\d]/g, '');

    this.formatCellphone();

    if (this.phoneInput) {
      this.phoneInput.nativeElement.value = this.formatted;
    }
  }

  private getValue(): PhoneValue {
    try {
      const number: PhoneNumber = this.phoneUtil.parseAndKeepRawInput(this.value, this.country);

      return {
        valid: this.phoneUtil.isValidNumberForRegion(number, this.country),
        country: this.country,
        countryCode: `+${number.getCountryCode()}`,
        nationalNumber: number.getNationalNumber()?.toString() ?? '',
        e164: this.phoneUtil.format(number, PhoneNumberFormat.E164),
      };
    } catch {
      return {
        valid: false,
        country: this.country,
        countryCode: this.dialCode,
        nationalNumber: '',
        e164: '',
      };
    }
  }

  // ---------- Flags / country picker ----------

  private getFlagEmoji(iso: string): string {
    if (!iso || iso.length !== 2) return '🏳️';

    const emoji = iso
      .toUpperCase()
      .split('')
      .map((c) => String.fromCodePoint(127397 + c.charCodeAt(0)))
      .join('');

    return twemoji.parse(emoji, { folder: 'svg', ext: '.svg' });
  }

  selectACountry(): void {
    this.selectCountry = !this.selectCountry;

    if (this.selectCountry) {
      setTimeout(() => {
        const container = this.elRef.nativeElement.querySelector('.phone-selection-card');

        if (container) {
          twemoji.parse(container, { folder: 'svg', ext: '.svg' });
        }
      }, 0);
    }
  }

  onSelectCountry(regionCode: string) {
    this.updateCountry(regionCode);

    this.selectCountry = false;

    this.emit();
  }
}