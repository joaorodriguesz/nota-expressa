/** A language model that answers with JSON following the given schema. */
export interface TextModel {
  complete(prompt: string, schema: object): Promise<string>;
  /** How long the user may wait for an answer before the app goes on without it. */
  timeoutMs: number;
}
