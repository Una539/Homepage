const modules = import.meta.glob('./*/*.md', { eager: true, import: 'default' });
export const articles = Object.values(modules).sort((a, b) => b.date.localeCompare(a.date));

export const collections = {
  zh: {
    projects: [{ slug: 'scheme-notebook', title: 'Scheme Notebook', summary: '在浏览器中运行 Scheme，使用独立单元组织代码和笔记。', body: '从全站顶栏右上角打开 Scheme 工作区，可在分栏和全屏间切换。每次执行都能继续使用当前会话中的定义。' }],
    works: [],
  },
  en: {
    projects: [{ slug: 'scheme-notebook', title: 'Scheme Notebook', summary: 'Run Scheme in the browser and arrange code and notes into cells.', body: 'Open the Scheme workspace from the top-right toolbar and switch between split and full-width views. Each run can use definitions from the current session.' }],
    works: [],
  },
};

export const tagNames = {
  zh: { scheme: 'Scheme', notes: '笔记' },
  en: { scheme: 'Scheme', notes: 'Notes' },
};

export const postsFor = (lang) => articles.filter((post) => post.lang === lang);
export const tagName = (lang, tag) => tagNames[lang]?.[tag] ?? tag;
