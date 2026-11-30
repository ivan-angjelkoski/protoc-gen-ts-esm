import { defineConfig } from 'vitepress'

export default defineConfig({
  title: 'protoc-gen-ts-esm',
  description: 'Generate tree-shakeable TypeScript protobuf bindings.',
  themeConfig: {
    nav: [
      { text: 'Guide', link: '/guide/getting-started' },
      { text: 'Options', link: '/guide/options' },
    ],
    sidebar: [
      {
        text: 'Guide',
        items: [
          { text: 'Getting started', link: '/guide/getting-started' },
          { text: 'Plugin options', link: '/guide/options' },
        ],
      },
    ],
    search: { provider: 'local' },
    socialLinks: [
      { icon: 'github', link: 'https://github.com/ivan-angjelkoski/protoc-gen-ts-esm' },
    ],
  },
})
