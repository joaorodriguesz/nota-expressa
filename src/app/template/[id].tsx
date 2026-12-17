import { Redirect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { createTemplate } from '@/features/templates/domain/createTemplate';
import { TemplateEditorScreen } from '@/features/templates/screens/TemplateEditorScreen';
import { useTemplate } from '@/features/templates/templateStore';

export default function TemplateRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const saved = useTemplate(id);
  const [blank] = useState(createTemplate);
  const template = isNew ? blank : saved;
  return template ? (
    <TemplateEditorScreen key={template.id} template={template} isNew={isNew} />
  ) : (
    <Redirect href="/templates" />
  );
}
