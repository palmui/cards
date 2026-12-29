import { profileCardPresentation, type ProfileCardProps } from './model.js';
import { cardIcon } from './icons.js';
export interface NativeProfileCardOptions extends ProfileCardProps {
  saved?: boolean | undefined;
  onSavedChange?: ((saved:boolean)=>void) | undefined;
  onContact?: (()=>void) | undefined;
}
export interface ProfileCardBinding {
  readonly element: HTMLElement;
  readonly saved: boolean;
  update(options: Partial<NativeProfileCardOptions>): void;
  destroy(): void;
}
let sequence=0;
export function mountProfileCard(host:HTMLElement,initial:NativeProfileCardOptions):ProfileCardBinding{
  const document=host.ownerDocument;
  const make=<K extends keyof HTMLElementTagNameMap>(tag:K,cls:string):HTMLElementTagNameMap[K]=>{const el=document.createElement(tag);el.className=cls;return el;};
  const article=make('article','palm-ui-card palm-ui-profile-card');
  const media=make('div','palm-ui-card__inset palm-ui-profile-card__media');
  const header=make('header','palm-ui-profile-card__header'),identity=make('div','palm-ui-profile-card__identity');
  const heading=make('h2','palm-ui-card__heading');
  const tree=host.getRootNode() as Partial<Document|ShadowRoot>;
  do{heading.id='palm-profile-card-'+(++sequence);}while(tree.getElementById?.(heading.id) ?? document.getElementById(heading.id));
  article.setAttribute('aria-labelledby',heading.id);identity.append(heading);header.append(identity);
  const description=make('p','palm-ui-card__description');
  const verified=make('span','palm-ui-profile-card__verified');verified.setAttribute('role','img');verified.append(cardIcon(document,'verified',16));
  const stats=make('dl','palm-ui-profile-card__stats');
  const footer=make('footer','palm-ui-profile-card__actions');
  const contact=make('button','palm-ui-button palm-ui-button--primary palm-ui-profile-card__contact');contact.type='button';
  const contactContent=make('span','palm-ui-button__content'),contactIcon=make('span','palm-ui-button__icon');contactIcon.setAttribute('aria-hidden','true');contactIcon.append(cardIcon(document,'mail',18));const contactText=document.createTextNode('');contactContent.append(contactIcon,contactText);contact.append(contactContent);
  const save=make('button','palm-ui-button palm-ui-button--secondary palm-ui-button--icon');save.type='button';const saveContent=make('span','palm-ui-button__content'),saveIcon=make('span','palm-ui-button__icon');saveIcon.setAttribute('aria-hidden','true');saveContent.append(saveIcon);save.append(saveContent);
  footer.append(contact,save);article.append(media,header,footer);
  let options={...initial},saved=Boolean(initial.saved),disposed=false,source:string|undefined,photo:HTMLImageElement|undefined;
  const placeholder=make('div','palm-ui-profile-card__placeholder');placeholder.setAttribute('aria-hidden','true');placeholder.append(cardIcon(document,'user',32));
  function releasePhoto(){photo?.removeEventListener('error',fail);photo=undefined;}
  function fail(event:Event){if(disposed||event.currentTarget!==photo)return;releasePhoto();media.replaceChildren(placeholder);}
  function renderSaved(){save.setAttribute('aria-pressed',String(saved));saveIcon.replaceChildren(cardIcon(document,saved?'bookmarked':'bookmark',18));}
  function render(){
    const props=profileCardPresentation(options);
    if(source!==props.imageSrc){
      source=props.imageSrc;releasePhoto();
      if(source){
        const image=document.createElement('img');photo=image;image.alt=props.imageAlt;image.decoding='async';image.addEventListener('error',fail);media.replaceChildren(image);image.src=source;
        if(image.complete&&image.naturalWidth===0&&image.currentSrc)fail({currentTarget:image} as unknown as Event);
      }else media.replaceChildren(placeholder);
    }else if(photo)photo.alt=props.imageAlt;
    heading.textContent=props.name;
    if(props.verified){verified.setAttribute('aria-label',props.verifiedLabel);verified.title=props.verifiedLabel;if(verified.parentNode!==identity)identity.append(verified);}else verified.remove();
    if(props.description){description.textContent=props.description;if(description.parentNode!==header)header.append(description);}else description.remove();
    if(props.stats.length){
      stats.replaceChildren(...props.stats.map(stat=>{
        const item=make('div','palm-ui-profile-card__stat'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=stat.label;
        if(stat.kind==='rating')dd.append(cardIcon(document,'star',14));dd.append(String(stat.value));item.append(dt,dd);return item;
      }));if(stats.parentNode!==article)article.insertBefore(stats,footer);
    }else stats.remove();
    contactText.data=props.contactLabel;save.setAttribute('aria-label',props.saveLabel);renderSaved();
  }
  function toggle(event:MouseEvent){if(event.defaultPrevented||disposed||save.matches(':disabled'))return;saved=!saved;renderSaved();options.onSavedChange?.(saved);}
  function contactAction(event:MouseEvent){if(!event.defaultPrevented&&!disposed&&!contact.matches(':disabled'))options.onContact?.();}
  save.addEventListener('click',toggle);contact.addEventListener('click',contactAction);
  try{render();host.append(article);}catch(error){destroy();throw error;}
  function destroy(){if(disposed)return;disposed=true;releasePhoto();save.removeEventListener('click',toggle);contact.removeEventListener('click',contactAction);article.remove();}
  return {element:article,get saved(){return saved;},update(next){if(disposed)return;options={...options,...next};if('saved' in next)saved=Boolean(next.saved);render();},destroy};
}
