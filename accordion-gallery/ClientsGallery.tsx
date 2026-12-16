import AccordionGallery, { type AccordionGalleryItem } from './AccordionGallery';

import redex from './clients/redex.webp';
import howa from './clients/howa.webp';
import nelixia from './clients/nelixia.webp';
import missenard from './clients/missenard.webp';
import cbSurfaces from './clients/cb-surfaces.webp';
import fondation from './clients/fondation-feron-vrau.webp';

// Non-breaking space before ":" so it never starts a new line (same rule as the site).
const nb = '\u00A0';

// Clients from the "Nos clients" part of the site.
// `link` = case-study URL (replace the #etude-… anchors). Leave it out when there is no case study.
const items: AccordionGalleryItem[] = [
  {
    image: redex,
    label: 'Redex',
    eyebrow: 'Industrie',
    description: `Mécanique de précision${nb}: feuille de route digitale, choix de l'ERP et programme de transformation européen.`,
    link: '#etude-redex',
  },
  {
    image: howa,
    label: 'Howa',
    eyebrow: 'Industrie',
    description: `Équipementier automobile de rang 1${nb}: ERP sécurisé, indicateurs en temps réel, futur système préparé.`,
    link: '#etude-howa',
  },
  {
    image: nelixia,
    label: 'Nelixia',
    eyebrow: 'Industrie',
    description: `Huiles essentielles et épices, 6 pays${nb}: organisation, automatisation et Odoo, des achats à la finance.`,
  },
  {
    image: missenard,
    label: 'Missenard',
    eyebrow: 'Construction',
    description: `Groupe familial, 26 sites${nb}: choix des logiciels métier et finance, pilotage du projet au quotidien.`,
    link: '#etude-missenard',
  },
  {
    image: cbSurfaces,
    label: 'CB Surfaces',
    eyebrow: 'Construction',
    description: `Cuisines et salles de bains${nb}: stocks et projets du groupe, configurateur produit, facture électronique.`,
  },
  {
    image: fondation,
    label: 'Fondation Féron-Vrau',
    eyebrow: 'Associations et fondations',
    description: `Fondation reconnue d'utilité publique${nb}: finance, dons et gestion de prêts en ligne sur Odoo.`,
    link: '#etude-fondation-feron-vrau',
  },
];

export default function ClientsGallery() {
  return (
    <AccordionGallery
      items={items}
      defaultIndex={2}
      expandRatio={0.52}
      trigger="hover"
      overlayColor="#0b0b0c"
      linkLabel="Lire l'étude de cas"
      ariaLabel="Nos clients"
    />
  );
}
