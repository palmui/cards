export interface ProfileCardStat {
  label: string;
  value: string | number;
  kind?: 'rating' | undefined;
}
export interface ProfileCardProps {
  name: string;
  description?: string | undefined;
  imageSrc?: string | null | undefined;
  imageAlt?: string | undefined;
  verified?: boolean | undefined;
  verifiedLabel?: string | undefined;
  stats?: readonly ProfileCardStat[] | undefined;
  contactLabel?: string | undefined;
  saveLabel?: string | undefined;
}
export const PROFILE_CARD_LABELS = Object.freeze({verifiedLabel:'Подтверждённый профиль',contactLabel:'Связаться',saveLabel:'Сохранить профиль'});
export function profileImageSource(source?: string | null): string { return source?.trim() ?? ''; }
export function profileCardPresentation(props: ProfileCardProps) {
  return {...props, imageSrc:profileImageSource(props.imageSrc), imageAlt:props.imageAlt??props.name,
    verifiedLabel:props.verifiedLabel??PROFILE_CARD_LABELS.verifiedLabel,
    contactLabel:props.contactLabel??PROFILE_CARD_LABELS.contactLabel,saveLabel:props.saveLabel??PROFILE_CARD_LABELS.saveLabel,
    stats:props.stats??[]};
}
