// Welke kolom in watches naar welke keuzelijst verwijst (zoals check_parameter_delete in de oude site).
export type LookupKind = {
  kind: string
  title: string
  col: string            // kolom in watches die de CODE bevat
  array?: boolean        // text[]-kolom
  labelCol?: string      // kolom in watches die het LABEL bevat (alleen indien aanwezig)
  single?: boolean       // code en label zijn altijd gelijk: één invoerveld
  caliberCol?: string    // ook gebruikt in calibers (movement / complications)
}

export const LOOKUP_KINDS: LookupKind[] = [
  { kind: 'type', title: 'Type', col: 'type', single: true },
  { kind: 'modelnaam', title: 'Model name', col: 'modelnaam', single: true },
  { kind: 'geslacht', title: 'Size / gender', col: 'geslacht', single: true },
  { kind: 'productie_status', title: 'Production status', col: 'productie_status', single: true },
  { kind: 'materiaal', title: 'Material (case / strap)', col: 'materiaal' },
  { kind: 'afwerking', title: 'Finish', col: 'afwerking_code', labelCol: 'afwerking' },
  { kind: 'materiaal_polsband', title: 'Strap material', col: 'materiaal_polsband_code', labelCol: 'materiaal_polsband' },
  { kind: 'model_polsband', title: 'Strap model', col: 'model_polsband', single: true },
  { kind: 'movement', title: 'Movement type', col: 'movement', single: true, caliberCol: 'movement' },
  { kind: 'complication', title: 'Complications', col: 'complications', array: true, single: true, caliberCol: 'complications' },
  { kind: 'stone', title: 'Stones / gem-setting', col: 'stones', array: true, single: true },
]
