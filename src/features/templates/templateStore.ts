import { createPersistentStore, useStore } from '@/shared/storage/persistentStore';
import { createId } from '@/shared/utils/id';
import type { Cents } from '@/shared/utils/money';
import { fold } from '@/shared/utils/text';

import { DEFAULT_TEMPLATES } from './domain/defaultTemplates';
import type { CatalogService, Template } from './domain/template';

export const templateStore = createPersistentStore<Template[]>({
  key: 'express-note/templates',
  initial: DEFAULT_TEMPLATES,
});

export const useTemplates = () => useStore(templateStore);

export const useTemplate = (id: string | undefined) =>
  useTemplates().find((template) => template.id === id);

export function saveTemplate(template: Template): Promise<void> {
  return templateStore.update((templates) =>
    templates.some((item) => item.id === template.id)
      ? templates.map((item) => (item.id === template.id ? template : item))
      : [template, ...templates],
  );
}

export function deleteTemplate(id: string): Promise<void> {
  return templateStore.update((templates) => templates.filter((item) => item.id !== id));
}

type RememberedService = Pick<CatalogService, 'name' | 'details'> & { unitPrice: Cents };

/** Teaches the template a service (or its new price) so the next quote recognizes it. */
export function rememberService(templateId: string, service: RememberedService): Promise<void> {
  return templateStore.update((templates) =>
    templates.map((template) => {
      if (template.id !== templateId) return template;
      const known = template.services.find((item) => fold(item.name) === fold(service.name));
      const learned: CatalogService = {
        id: known?.id ?? createId(),
        name: service.name,
        details: service.details,
        price: service.unitPrice,
      };
      return {
        ...template,
        services: known
          ? template.services.map((item) => (item.id === known.id ? learned : item))
          : [...template.services, learned],
      };
    }),
  );
}
