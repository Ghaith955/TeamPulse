import { Pipe, PipeTransform } from '@angular/core';
import { t } from './i18n';

/** `{{ 'Sign in' | t }}` or `{{ 'Hello {name}' | t: { name: user } }}`: see i18n.ts. */
@Pipe({ name: 't' })
export class TPipe implements PipeTransform {
  transform(key: string | null | undefined, params?: Record<string, string | number | null | undefined>): string {
    return key ? t(key, params) : '';
  }
}
