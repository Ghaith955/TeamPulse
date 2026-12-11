import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';

import { AppModule } from './app/app.module';
import { applyDocumentLanguage } from './app/core/i18n';

applyDocumentLanguage(); // <html lang> and dir (right to left for Arabic)


platformBrowserDynamic().bootstrapModule(AppModule)
  .catch(err => console.error(err));
