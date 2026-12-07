import { StrictMode } from 'react';
import { PassThrough } from 'stream';
import { renderToPipeableStream } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import { HelmetProvider, type HelmetServerState } from 'react-helmet-async';
import App from './App.tsx';
import { preloadPost } from './lib/posts';

export interface RenderResult {
  html: string;
  helmet: HelmetServerState | undefined;
}

export async function render(url: string): Promise<RenderResult> {
  const helmetContext: { helmet?: HelmetServerState } = {};

  // Post data is one chunk per post (src/lib/posts.ts). Load this route's post before rendering, so the post page
  // renders in one pass on the server.
  const postRoute = /^\/blog\/([^/?#]+)\/?(?:[?#].*)?$/.exec(url);
  if (postRoute) await preloadPost(decodeURIComponent(postRoute[1]));

  return new Promise((resolve, reject) => {
    const stream = new PassThrough();
    const chunks: Buffer[] = [];
    stream.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
    stream.on('end', () => {
      resolve({
        html: Buffer.concat(chunks).toString('utf8'),
        helmet: helmetContext.helmet,
      });
    });
    stream.on('error', reject);

    const { pipe, abort } = renderToPipeableStream(
      <StrictMode>
        <HelmetProvider context={helmetContext}>
          <StaticRouter location={url}>
            <App />
          </StaticRouter>
        </HelmetProvider>
      </StrictMode>,
      {
        onAllReady() {
          pipe(stream);
        },
        onError(err) {
          reject(err);
        },
      },
    );

    const timeoutId = setTimeout(() => {
      abort();
      reject(new Error(`renderToPipeableStream timed out for ${url}`));
    }, 15000);
    stream.on('end', () => clearTimeout(timeoutId));
  });
}
