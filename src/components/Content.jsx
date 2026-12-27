import { createMemo, For, Show } from 'solid-js';
import { Title } from '@solidjs/meta';
import { collections, postsFor, tagName } from '../content/index.js';
import { copy, href, label, siteName } from '../site.js';

export function PageTitle(props) {
  return <Title>{props.title} · {siteName}</Title>;
}

export function Missing(props) {
  return <><PageTitle title="404" /><h1>404</h1><p>{copy[props.lang].missing}</p></>;
}

export function Tags(props) {
  return (
    <ul class="tags">
      <For each={props.tags}>{(tag) => (
        <li><a href={href(props.lang, 'tags', tag)}>{tagName(props.lang, tag)}</a></li>
      )}</For>
    </ul>
  );
}

export function ArticleList(props) {
  return (
    <ul class="entry-list">
      <For each={props.posts}>{(post) => (
        <li class="entry">
          <time datetime={post.date}>{post.date}</time>
          <div>
            <h3><a href={href(props.lang, 'blog', post.slug)}>{post.title}</a></h3>
            <p>{post.summary}</p>
            <Tags lang={props.lang} tags={post.tags} />
          </div>
          <a class="entry-link" href={href(props.lang, 'blog', post.slug)}
            aria-label={copy[props.lang].read + ' ' + post.title}>{copy[props.lang].read} ↗</a>
        </li>
      )}</For>
    </ul>
  );
}

export function Article(props) {
  return (
    <article>
      <PageTitle title={props.post.title} />
      <a class="back-link" href={href(props.lang, 'blog')}>← {label(props.lang, 'blog')}</a>
      <header class="article-heading">
        <time datetime={props.post.date}>{props.post.date}</time>
        <h1>{props.post.title}</h1>
        <p class="lead">{props.post.summary}</p>
        <Tags lang={props.lang} tags={props.post.tags} />
      </header>
      <div class="prose" innerHTML={props.post.html} />
    </article>
  );
}

export function ProjectList(props) {
  return (
    <ul class="entry-list">
      <For each={props.items}>{(item) => (
        <li class="entry collection-entry">
          <div>
            <h3><a href={href(props.lang, props.section, item.slug)}>{item.title}</a></h3>
            <p>{item.summary}</p>
          </div>
          <a class="entry-link" href={href(props.lang, props.section, item.slug)}
            aria-label={copy[props.lang].read + ' ' + item.title}>↗</a>
        </li>
      )}</For>
    </ul>
  );
}

export function TagIndex(props) {
  const counts = createMemo(() => {
    const counts = new Map();
    for (const post of postsFor(props.lang)) {
      for (const tag of post.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
    return [...counts].sort(([a], [b]) => a.localeCompare(b));
  });

  return (
    <ul class="entry-list">
      <For each={counts()}>{([tag, count]) => (
        <li class="entry collection-entry">
          <a href={href(props.lang, 'tags', tag)}>{tagName(props.lang, tag)}</a>
          <span class="muted">{count}</span>
        </li>
      )}</For>
    </ul>
  );
}

export function Archive(props) {
  const groups = createMemo(() => {
    const years = new Map();
    for (const post of postsFor(props.lang)) {
      const year = post.date.slice(0, 4);
      if (!years.has(year)) years.set(year, []);
      years.get(year).push(post);
    }
    return [...years];
  });

  return <For each={groups()}>{([year, posts]) => (
    <section class="archive-year"><h2>{year}</h2><ArticleList lang={props.lang} posts={posts} /></section>
  )}</For>;
}

export function CollectionDetail(props) {
  const item = createMemo(() => collections[props.lang][props.section]?.find((entry) => entry.slug === props.slug));

  return (
    <Show when={item()} fallback={<Missing lang={props.lang} />}>
      <article>
        <PageTitle title={item().title} />
        <a class="back-link" href={href(props.lang, props.section)}>← {label(props.lang, props.section)}</a>
        <h1>{item().title}</h1>
        <p class="lead">{item().summary}</p>
        <p class="prose">{item().body}</p>
      </article>
    </Show>
  );
}
