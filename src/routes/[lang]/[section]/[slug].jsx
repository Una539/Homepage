import { createMemo, Match, Switch } from 'solid-js';
import { Article, ArticleList, CollectionDetail, Missing, PageTitle } from '../../../components/Content.jsx';
import { postsFor, tagName } from '../../../content/index.js';
import { href, isLanguage, label } from '../../../site.js';

export default function Detail(props) {
  const lang = () => props.params.lang;
  const section = () => props.params.section;
  const slug = () => props.params.slug;
  const post = createMemo(() => postsFor(lang()).find((item) => item.slug === slug()));
  const tagged = createMemo(() => postsFor(lang()).filter((item) => item.tags.includes(slug())));

  return (
    <Switch fallback={<Missing lang={lang() === 'en' ? 'en' : 'zh'} />}>
      <Match when={isLanguage(lang()) && section() === 'blog' && post()}>
        <Article lang={lang()} post={post()} />
      </Match>
      <Match when={isLanguage(lang()) && section() === 'tags' && tagged().length}>
        <PageTitle title={tagName(lang(), slug())} />
        <a class="back-link" href={href(lang(), 'tags')}>← {label(lang(), 'tags')}</a>
        <h1 class="page-heading">{tagName(lang(), slug())}</h1>
        <h2 class="sr-only">{label(lang(), 'blog')}</h2>
        <ArticleList lang={lang()} posts={tagged()} />
      </Match>
      <Match when={isLanguage(lang()) && ['projects', 'works'].includes(section())}>
        <CollectionDetail lang={lang()} section={section()} slug={slug()} />
      </Match>
    </Switch>
  );
}
