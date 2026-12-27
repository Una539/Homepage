import { createMemo, Match, Switch } from 'solid-js';
import { Archive, ArticleList, Missing, PageTitle, ProjectList, TagIndex } from '../../../components/Content.jsx';
import { collections, postsFor } from '../../../content/index.js';
import { copy, isLanguage, label, navigation } from '../../../site.js';

export default function Section(props) {
  const lang = () => props.params.lang;
  const section = () => props.params.section;
  const posts = createMemo(() => postsFor(lang()));

  return (
    <Switch fallback={<Missing lang={lang() === 'en' ? 'en' : 'zh'} />}>
      <Match when={isLanguage(lang()) && navigation.slice(1).includes(section())}>
        <PageTitle title={label(lang(), section())} />
        <h1 class="page-heading">{label(lang(), section())}</h1>
        <Switch>
          <Match when={section() === 'blog'}><h2 class="sr-only">{label(lang(), 'blog')}</h2><ArticleList lang={lang()} posts={posts()} /></Match>
          <Match when={section() === 'projects' || section() === 'works'}><h2 class="sr-only">{label(lang(), section())}</h2><ProjectList lang={lang()} section={section()} items={collections[lang()][section()]} /></Match>
          <Match when={section() === 'tags'}><TagIndex lang={lang()} /></Match>
          <Match when={section() === 'archive'}><Archive lang={lang()} /></Match>
          <Match when={section() === 'about'}><p class="prose">{copy[lang()].about}</p></Match>
        </Switch>
      </Match>
    </Switch>
  );
}
