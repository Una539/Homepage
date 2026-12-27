import { useLocation } from '@solidjs/router';
import { httpStatus } from '@solidjs/web';
import { Missing } from '../components/Content.jsx';
import { languageOf } from '../site.js';

export const route = { preload: () => httpStatus(404) };

export default function NotFound() {
  const location = useLocation();
  return <Missing lang={languageOf(location.pathname)} />;
}
