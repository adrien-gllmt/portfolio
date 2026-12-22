import type { GlobalConfig } from 'payload'

import { publishedOrSignedIn, signedIn } from '../access'
import { seoFields } from '../fields/seo'

const heading = (name: string, en: string) => ({
  name,
  type: 'text' as const,
  required: true,
  localized: true,
  admin: { placeholder: en },
})

export const Home: GlobalConfig = {
  slug: 'home',
  label: 'Home',
  admin: { group: 'Site' },
  access: { read: publishedOrSignedIn, update: signedIn },
  versions: { drafts: { autosave: true }, max: 50 },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          name: 'hero',
          label: 'Introduction',
          fields: [
            {
              name: 'tagline',
              type: 'text',
              required: true,
              localized: true,
              admin: { placeholder: 'Front-end & full-stack developer' },
            },
            { name: 'intro', type: 'textarea', required: true, localized: true },
            {
              type: 'row',
              fields: [
                {
                  name: 'cvLabel',
                  type: 'text',
                  required: true,
                  localized: true,
                  label: 'CV button',
                  admin: { placeholder: 'My CV' },
                },
                {
                  name: 'contactLabel',
                  type: 'text',
                  required: true,
                  localized: true,
                  label: 'Contact button',
                  admin: { placeholder: 'Contact me' },
                },
              ],
            },
          ],
        },
        {
          name: 'headings',
          label: 'Section headings',
          fields: [
            {
              type: 'row',
              fields: [heading('projects', 'Projects'), heading('about', 'About'), heading('experience', 'Experience')],
            },
            {
              type: 'row',
              fields: [heading('skills', 'Skills'), heading('blog', 'Blog'), heading('contact', 'Contact')],
            },
          ],
        },
        {
          name: 'about',
          label: 'About',
          fields: [
            {
              name: 'text',
              type: 'richText',
              required: true,
              localized: true,
              admin: { description: 'Shown from the tablet up, in two columns.' },
            },
            {
              name: 'short',
              type: 'richText',
              localized: true,
              admin: { description: 'A shorter version for phones. Without it, phones show the full text.' },
            },
          ],
        },
        {
          name: 'skills',
          label: 'Skills',
          fields: [
            {
              name: 'branches',
              type: 'array',
              minRows: 1,
              maxRows: 4,
              labels: { singular: 'Branch', plural: 'Branches' },
              admin: { description: 'Up to four branches, each with its own shape.' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'name', type: 'text', required: true, localized: true },
                    {
                      name: 'shape',
                      type: 'select',
                      required: true,
                      options: ['circle', 'square', 'triangle', 'diamond'].map((v) => ({
                        label: v[0].toUpperCase() + v.slice(1),
                        value: v,
                      })),
                    },
                  ],
                },
                {
                  name: 'technologies',
                  type: 'relationship',
                  relationTo: 'technologies',
                  hasMany: true,
                  required: true,
                  admin: {
                    isSortable: true,
                    description:
                      'Shown in this order. Drag to reorder, × to remove, + to add a technology that isn’t listed yet.',
                  },
                },
              ],
            },
          ],
        },
        {
          name: 'contact',
          label: 'Contact',
          fields: [
            {
              name: 'question',
              type: 'text',
              required: true,
              localized: true,
              admin: { placeholder: 'A project in mind? A job offer? Or just a question?' },
            },
            {
              name: 'sub',
              type: 'text',
              localized: true,
              admin: { placeholder: 'Tell me about it. A few lines are enough.' },
            },
            {
              type: 'row',
              fields: [
                { name: 'nameLabel', type: 'text', required: true, localized: true, label: 'Name label' },
                { name: 'emailLabel', type: 'text', required: true, localized: true, label: 'Email label' },
                { name: 'emailHint', type: 'text', localized: true, label: 'Email hint' },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'subjectLabel',
                  type: 'text',
                  required: true,
                  localized: true,
                  label: 'Subject label',
                  admin: {
                    placeholder: 'Subject',
                    description: 'An optional field; it becomes the subject of the email to you.',
                  },
                },
                { name: 'messageLabel', type: 'text', required: true, localized: true, label: 'Message label' },
                { name: 'submitLabel', type: 'text', required: true, localized: true, label: 'Send button' },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'sent',
                  type: 'text',
                  required: true,
                  localized: true,
                  label: 'Sent message',
                  admin: { placeholder: 'Thanks! I’ll reply soon.' },
                },
                {
                  name: 'failed',
                  type: 'text',
                  required: true,
                  localized: true,
                  label: 'Error message',
                  admin: { placeholder: 'It didn’t send. Try again in a moment.' },
                },
              ],
            },
          ],
        },
        { label: 'SEO', fields: [seoFields()] },
      ],
    },
  ],
}
