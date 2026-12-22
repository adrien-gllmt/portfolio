import type { Block } from 'payload'

export const Code: Block = {
  slug: 'code',
  labels: { singular: 'Code', plural: 'Code excerpts' },
  interfaceName: 'CodeBlock',
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'file', type: 'text', admin: { description: 'The file name shown above the code.' } },
        {
          name: 'language',
          type: 'select',
          defaultValue: 'plaintext',
          options: [
            'plaintext',
            'html',
            'css',
            'javascript',
            'typescript',
            'json',
            'shell',
            'php',
            'python',
            'go',
            'csharp',
            'java',
            'kotlin',
            'vue',
            'sql',
            'yaml',
            'dockerfile',
          ].map((value) => ({ label: value, value })),
        },
      ],
    },
    { name: 'code', type: 'code', required: true },
  ],
}
