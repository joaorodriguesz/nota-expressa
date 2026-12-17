import type { FieldKind, TemplateField } from '@/features/templates/domain/template';

import type { FieldExtraction } from './extractFields';
import { extractPlate } from './extractPlate';
import { extractVehicle } from './extractVehicle';

/** Cars and plates have a recognizable shape, so they are found even without their label. */
export function extractVehicleFields(text: string, fields: TemplateField[]): FieldExtraction {
  const values: Record<string, string> = {};
  const idOf = (kind: FieldKind) => fields.find((field) => field.kind === kind)?.id;
  const [vehicleId, yearId, plateId] = [idOf('vehicle'), idOf('year'), idOf('plate')];
  let rest = text;

  if (plateId) {
    const plate = extractPlate(rest);
    if (plate.value) values[plateId] = plate.value;
    rest = plate.rest;
  }
  if (vehicleId) {
    const vehicle = extractVehicle(rest);
    if (vehicle.value) {
      const { name, year } = vehicle.value;
      values[vehicleId] = year && !yearId ? `${name} ${year}` : name;
      if (year && yearId) values[yearId] = year;
    }
    rest = vehicle.rest;
  }
  return { values, rest };
}
