import { useLocation } from '@solidjs/router';
import { createMemo, Show } from 'solid-js';
import Halftone from '../../components/Halftone.jsx';
import { ArticleList, Missing, PageTitle, ProjectList } from '../../components/Content.jsx';
import { collections, postsFor } from '../../content/index.js';
import { copy, href, isLanguage, languageOf, siteName } from '../../site.js';

export default function Home() {
  const location = useLocation();
  const lang = () => languageOf(location.pathname);
  const featured = createMemo(() => postsFor(lang()).filter((post) => post.featured));

  return (
    <Show when={location.pathname === '/' || isLanguage(location.pathname.split('/')[1])}
      fallback={<Missing lang={lang()} />}>
      <PageTitle title={lang() === 'zh' ? '首页' : 'Home'} />
      <section class="hero">
        <Halftone />
        <h1>{siteName}</h1>
        <p class="lead">{copy[lang()].intro}</p>
      </section>
      <section class="welcome">
        <h2>{lang() === 'zh' ? '欢迎' : 'Welcome'}</h2>
        <p>{copy[lang()].welcome}</p>
      </section>
      <Show when={featured().length}>
        <section class="home-section">
          <div class="section-heading">
            <h2>{copy[lang()].featured}</h2>
            <a href={href(lang(), 'blog')}>{copy[lang()].allPosts} ↗</a>
          </div>
          <ArticleList lang={lang()} posts={featured()} />
        </section>
      </Show>
      <section class="home-section">
        <h2>{copy[lang()].featuredProjects}</h2>
        <ProjectList lang={lang()} section="projects" items={collections[lang()].projects} />
      </section>
    </Show>
  );
}
