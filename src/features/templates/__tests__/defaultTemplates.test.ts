import { createTemplate } from '../domain/createTemplate';
import { DEFAULT_TEMPLATES } from '../domain/defaultTemplates';

it.each([...DEFAULT_TEMPLATES, { ...createTemplate(), name: 'new template' }])(
  'gives "$name" a validity of 7 days',
  ({ fields }) => {
    expect(fields.find((field) => field.id === 'validity')?.defaultValue).toBe('7 dias');
  },
);

it('ships only the auto detailing template', () => {
  expect(DEFAULT_TEMPLATES.map((template) => template.name)).toEqual(['Estética automotiva']);
});
