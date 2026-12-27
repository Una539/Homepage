import { HydrationScript, getRequestEvent } from '@solidjs/web';
import { languageOf } from './site.js';

export default function Document(props) {
  const request = getRequestEvent()?.request;
  const lang = request ? languageOf(new URL(request.url).pathname) : 'zh';

  return (
    <html lang={lang}>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <HydrationScript />
      </head>
      <body>{props.children}</body>
    </html>
  );
}
