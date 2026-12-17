/** A small language model that answers with JSON following the given schema. */
export interface TextModel {
  complete(prompt: string, schema: object): Promise<string>;
}
