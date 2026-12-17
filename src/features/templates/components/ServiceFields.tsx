import { TextField } from '@/shared/ui/TextField';

interface ServiceFieldsProps {
  name: string;
  details: string;
  onChangeName: (name: string) => void;
  onChangeDetails: (details: string) => void;
}

/** Name and description inputs, shared by the quote item and the template service. */
export function ServiceFields({
  name,
  details,
  onChangeName,
  onChangeDetails,
}: ServiceFieldsProps) {
  return (
    <>
      <TextField
        label="Serviço ou produto"
        value={name}
        onChangeText={onChangeName}
        placeholder="Ex.: Lavagem detalhada"
      />
      <TextField
        label="O que está incluído (se quiser)"
        value={details}
        onChangeText={onChangeDetails}
        multiline
        placeholder="Ex.: Limpeza externa, rodas e pneus"
      />
    </>
  );
}
